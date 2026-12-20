// Neon backend: Neon Auth for sign-in, Neon Data API for data. Same shape and same rules as local.ts;
// the rules themselves are enforced by RLS and the functions in backend/neon/migrations/001_schema.sql.
// Therapists sign in with email + password, patients with email + one-time code (spec, open decision 1).
// No clinical content is cached in browser storage: only the SDK's auth session is kept.
import { createClient } from '@neon/neon-js'
import { ApiError, type ApiErrorCode, type Invite, type NewTask, type Patient, type Report, type ReportInput, type Task, type Therapist } from './types'

const CODES: ApiErrorCode[] = ['not_allowed', 'not_found', 'invalid_code', 'code_used', 'code_expired', 'already_joined',
  'invalid_report', 'event_in_future', 'task_ended']

/** RAISE EXCEPTION messages in the schema are the error codes; anything else is treated as a network problem. */
function fail(err: unknown): never {
  const msg = typeof err === 'object' && err && 'message' in err ? String((err as { message: unknown }).message) : ''
  const code = CODES.find(c => msg === c || msg.includes(c))
  throw new ApiError(code ?? 'network')
}
async function run<T>(q: PromiseLike<{ data: T | null; error: unknown }>): Promise<T> {
  let res: { data: T | null; error: unknown }
  try { res = await q } catch (e) { fail(e) }
  if (res.error) fail(res.error)
  return res.data as T
}

type ReportRow = {
  id: string; patient_id: string; task_id: string | null; kind: Report['kind']; event_at: string; started_at: string
  created_at: string; current_version: number; report_version: { version_no: number; payload: unknown }[]
}
const REPORT_COLS = 'id, patient_id, task_id, kind, event_at, started_at, created_at, current_version, report_version(version_no, payload)'
const toReport = (r: ReportRow): Report => {
  const v = r.report_version.find(x => x.version_no === r.current_version) ?? r.report_version.at(-1)
  return { id: r.id, patient_id: r.patient_id, task_id: r.task_id, kind: r.kind, payload: v?.payload,
    event_at: r.event_at, started_at: r.started_at, created_at: r.created_at } as Report
}
const TASK_COLS = 'id, patient_id, type, title, instruction, frequency_count, frequency_period, due_date, status, created_at'
const PATIENT_COLS = 'id, therapist_id, nickname, session_weekday, created_at, joined_at'

// The SDK registers Better Auth's Email OTP plugin at runtime (adapter-core.js), but its types leave it out.
type AuthResult = { error?: unknown } | null | undefined
type OtpAuth = {
  emailOtp: { sendVerificationOtp(a: { email: string; type: 'sign-in' }): Promise<AuthResult> }
  signIn: { emailOtp(a: { email: string; otp: string }): Promise<AuthResult> }
}
/** Auth calls may throw or return { error }: treat both as failure. */
async function authCall(p: Promise<AuthResult>) {
  const r = await p
  if (r && r.error) throw r.error
}

export function createNeonApi(url: string) {
  const client = createClient(url)
  const otp = client.auth as unknown as OtpAuth
  // Who is signed in. Filled by init() and the sign-in calls, so the route guards can read it synchronously.
  const session = { therapist: null as Therapist | null, patient: null as Patient | null, signedIn: false }

  async function loadRole() {
    session.therapist = null; session.patient = null
    const { data } = await client.auth.getSession()
    session.signedIn = Boolean(data?.session)
    if (!session.signedIn) return
    // RLS returns only the caller's own row, so no filter is needed: one of these is empty.
    const [t] = await run(client.from('therapist').select('id, display_name, email').limit(1)) as Therapist[]
    if (t) { session.therapist = t; return }
    const [p] = await run(client.from('patient').select(PATIENT_COLS).limit(1)) as Patient[]
    session.patient = p ?? null
  }

  /** Ends any current session first, so a new sign-in never inherits the previous user's cached session. */
  async function signOutQuietly() {
    session.therapist = null; session.patient = null; session.signedIn = false
    try { await client.auth.signOut() } catch { /* already signed out */ }
  }

  const reportsOf = async (patientId: string) =>
    (await run(client.from('report').select(REPORT_COLS).eq('patient_id', patientId).order('event_at')) as ReportRow[]).map(toReport)

  return {
    /** Restores a saved sign-in before the first render. */
    async init() { try { await loadRole() } catch { /* offline: start signed out */ } },

    // ── therapist ──
    async therapistLogin(email: string, password: string) {
      await signOutQuietly()
      try { await authCall(client.auth.signIn.email({ email: email.trim().toLowerCase(), password }) as Promise<AuthResult>) }
      catch { throw new ApiError('bad_login') }
      await loadRole()
      if (!session.therapist) { await signOutQuietly(); throw new ApiError('bad_login') } // a patient account, or no therapist row
      return session.therapist
    },
    currentTherapist: () => session.therapist,
    therapistLogout: signOutQuietly,

    async listPatients() {
      const [patients, invites, reports] = await Promise.all([
        run(client.from('patient').select(PATIENT_COLS).order('created_at')) as Promise<Patient[]>,
        run(client.from('invite').select('code, expires_at, patient_id').is('used_at', null).order('created_at')) as Promise<(Invite & { patient_id: string })[]>,
        run(client.from('report').select('patient_id, created_at')) as Promise<{ patient_id: string; created_at: string }[]>,
      ])
      return patients.map(p => {
        const last = reports.filter(r => r.patient_id === p.id).map(r => r.created_at).sort().at(-1) ?? null
        const inv = p.joined_at ? null : invites.filter(i => i.patient_id === p.id).at(-1) ?? null
        return { patient: p, lastReportAt: last, invite: inv && { code: inv.code, expires_at: inv.expires_at } }
      })
    },
    async createPatient(nickname: string, session_weekday: number) {
      const [r] = await run(client.rpc('create_patient', { p_nickname: nickname, p_session_weekday: session_weekday })) as
        { patient_id: string; code: string; expires_at: string }[]
      const patient = await run(client.from('patient').select(PATIENT_COLS).eq('id', r.patient_id).single()) as Patient
      return { patient, invite: { code: r.code, expires_at: r.expires_at } }
    },
    async issueInvite(patientId: string): Promise<Invite> {
      const [r] = await run(client.rpc('issue_invite', { p_patient_id: patientId })) as Invite[]
      return r
    },
    async patientData(patientId: string) {
      const [patient] = await run(client.from('patient').select(PATIENT_COLS).eq('id', patientId)) as Patient[]
      if (!patient) throw new ApiError('not_found') // RLS hides other therapists' patients: same as "doesn't exist"
      const [tasks, reports] = await Promise.all([
        run(client.from('task').select(TASK_COLS).eq('patient_id', patientId).order('created_at')) as Promise<Task[]>,
        reportsOf(patientId),
      ])
      return { patient, tasks, reports }
    },
    async createTask(input: NewTask) {
      return await run(client.from('task').insert(input).select(TASK_COLS).single()) as Task
    },
    async report(reportId: string) {
      const [row] = await run(client.from('report').select(REPORT_COLS).eq('id', reportId)) as ReportRow[]
      if (!row) throw new ApiError('not_found')
      const [patient] = await run(client.from('patient').select(PATIENT_COLS).eq('id', row.patient_id)) as Patient[]
      const [task] = row.task_id ? await run(client.from('task').select(TASK_COLS).eq('id', row.task_id)) as Task[] : []
      return { report: toReport(row), patient, task: (task ?? null) as Task | null } // null for patient-initiated logs
    },

    // ── patient: email + one-time code, then the join code from the therapist ──
    async patientSendCode(email: string) {
      try { await authCall(otp.emailOtp.sendVerificationOtp({ email: email.trim().toLowerCase(), type: 'sign-in' })) }
      catch { throw new ApiError('network') }
    },
    /** Returns whether this account is already linked to a patient (then the join code step is skipped). */
    async patientVerifyCode(email: string, code: string) {
      await signOutQuietly()
      try { await authCall(otp.signIn.emailOtp({ email: email.trim().toLowerCase(), otp: code.replace(/\D/g, '') })) }
      catch { throw new ApiError('bad_otp') }
      await loadRole()
      if (session.therapist) { await signOutQuietly(); throw new ApiError('not_allowed') }
      return { joined: Boolean(session.patient) }
    },
    isPatientSignedIn: () => session.signedIn && !session.therapist,
    async redeemInvite(raw: string) {
      await run(client.rpc('redeem_invite', { p_code: raw }))
      await loadRole()
      if (!session.patient) throw new ApiError('not_allowed')
      return session.patient
    },
    currentPatient: () => session.patient,
    async myData() {
      const p = session.patient
      if (!p) throw new ApiError('not_allowed')
      const [patient] = await run(client.from('patient').select(PATIENT_COLS).eq('id', p.id)) as Patient[]
      const [tasks, reports] = await Promise.all([
        run(client.from('task').select(TASK_COLS).eq('patient_id', p.id).eq('status', 'active').order('created_at')) as Promise<Task[]>,
        reportsOf(p.id),
      ])
      return { patient, tasks, reports }
    },
    async saveReport(r: { id: string; task_id: string; event_at: string; started_at: string } & ReportInput) {
      const row = await run(client.rpc('save_report', {
        p_id: r.id, p_task_id: r.task_id, p_kind: r.kind, p_event_at: r.event_at, p_started_at: r.started_at, p_payload: r.payload,
      })) as Omit<ReportRow, 'report_version'>
      return { ...r, patient_id: row.patient_id, created_at: row.created_at } as Report
    },
    patientLogout: signOutQuietly,

    // Local-demo shortcuts do nothing here (the demo tools are hidden outside local mode).
    demoEnterAsPatient() {},
    demoPatientLogout() {},
  }
}
