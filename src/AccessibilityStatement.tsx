// הצהרת נגישות. Required by the Equal Rights for Persons with Disabilities regulations (Service Accessibility, sec. 35):
// it lists the adjustments made and the accessibility coordinator's details, and which screen readers were tested.
// Draft for the course prototype: items marked "להשלמה" must be filled in before real users get the app.
import { Card, Page } from './ui/kit'

const STATEMENT_DATE = '29 בנובמבר 2026'

const done = [
  'ממשק בעברית ובכיוון מימין לשמאל, עם הגדרת שפה בקוד הדף.',
  'קישור ״דילוג לתוכן הראשי״ בתחילת כל מסך.',
  'לכל מסך כותרת משלו, גם בלשונית הדפדפן.',
  'במעבר בין מסכים הפוקוס עובר לכותרת המסך החדש, כך שקורא מסך מכריז עליו.',
  'אפשר להפעיל הכול במקלדת, עם סימון מיקוד בולט.',
  'ניגודיות צבעים לפי רמה AA, וצבע אינו הסימן היחיד לבחירה.',
  'כל שדה בטופס מקושר לתווית שלו. הודעות שגיאה ואישורי שמירה מוכרזים לקורא מסך.',
  'סליידר 0–100 מציג את המספר שנבחר ומכריז עליו, ויש תוויות קצה.',
  'אזורי לחיצה בגודל 44 פיקסלים לפחות, נוחים לאגודל.',
  'הגדלת טקסט עד 200% בלי אובדן תוכן.',
  'תפריט ״נגישות״ מובנה: גודל טקסט, ניגודיות גבוהה, הדגשת קישורים ועצירת אנימציות. אין סרגל או תוסף של צד שלישי.',
  'כיבוד הגדרת ״הפחתת תנועה״ של מערכת ההפעלה.',
  'קישור שנפתח בחלון חדש מסומן ככזה.',
  'קווי סיוע נגישים מכל מסך של המטופל.',
]

const limits = [
  'הקלטה ותמלול בדיבור עוד לא קיימים באבטיפוס. בינתיים כל השדות זמינים בהקלדה.',
  'האפליקציה טרם נבדקה עם קוראי מסך. הבדיקה מתוכננת עם NVDA במחשב, VoiceOver ב-iPhone ו-TalkBack באנדרואיד, ותפורט כאן אחרי שתתבצע.',
  'הבדיקות האוטומטיות (axe) מכסות רק חלק מהתקן. בדיקה ידנית מלאה לפי טופס הבדיקה של נציבות שוויון זכויות לאנשים עם מוגבלות עוד לא בוצעה.',
]

export function AccessibilityStatement() {
  return (
    <Page title="הצהרת נגישות" lead={`עודכנה ב-${STATEMENT_DATE}`}>
      <div className="space-y-6">
        <Card>
          <p>
            אנחנו רוצים שכל מטופל ומטפל יוכלו להשתמש ביומי, כולל אנשים עם מוגבלות. האפליקציה מתוכננת לעמוד
            בתקן הישראלי 5568, שמבוסס על הנחיות WCAG 2.0 ברמה AA, לפי תקנות שוויון זכויות לאנשים עם מוגבלות
            (התאמות נגישות לשירות).
          </p>
          <p className="mt-3 font-medium">מצב: אבטיפוס בהדגמה. ההנגשה בתהליך ועדיין לא נבדקה במלואה.</p>
        </Card>

        <section aria-labelledby="s-done">
          <h2 id="s-done" className="text-xl font-semibold mb-3">מה הונגש</h2>
          <Card><ul className="list-disc ps-5 space-y-1.5">{done.map(d => <li key={d}>{d}</li>)}</ul></Card>
        </section>

        <section aria-labelledby="s-limits">
          <h2 id="s-limits" className="text-xl font-semibold mb-3">מגבלות ידועות</h2>
          <Card><ul className="list-disc ps-5 space-y-1.5">{limits.map(d => <li key={d}>{d}</li>)}</ul></Card>
        </section>

        <section aria-labelledby="s-tech">
          <h2 id="s-tech" className="text-xl font-semibold mb-3">דפדפנים וקוראי מסך</h2>
          <Card>
            <p>האפליקציה מותאמת לגרסאות עדכניות של Chrome,‏ Safari,‏ Firefox ו-Edge, בטלפון ובמחשב.</p>
            <p className="mt-2">קוראי מסך: טרם נבדק. ראו ״מגבלות ידועות״.</p>
          </Card>
        </section>

        <section aria-labelledby="s-contact">
          <h2 id="s-contact" className="text-xl font-semibold mb-3">רכז הנגישות ופנייה בנושא נגישות</h2>
          <Card>
            <p>נתקלתם בבעיית נגישות? נשמח לשמוע ולתקן. כדאי לציין באיזה מסך, מה ניסיתם לעשות, ובאיזה דפדפן וקורא מסך השתמשתם.</p>
            <dl className="mt-4 space-y-2">
              <div><dt className="font-medium inline">שם רכז הנגישות: </dt><dd className="inline text-muted">להשלמה לפני השקה</dd></div>
              <div><dt className="font-medium inline">טלפון: </dt><dd className="inline text-muted">להשלמה לפני השקה</dd></div>
              <div><dt className="font-medium inline">דואר אלקטרוני: </dt><dd className="inline text-muted">להשלמה לפני השקה</dd></div>
            </dl>
          </Card>
        </section>
      </div>
    </Page>
  )
}
