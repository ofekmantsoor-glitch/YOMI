// Accessibility statement (הצהרת נגישות). The sections follow what Kol Zchut lists for a statement:
// how the site was made accessible, how to use it, what is not accessible yet and the alternatives,
// and how to contact the operator about accessibility problems. Source: kolzchut.org.il, "הנגשת אתרי אינטרנט ואפליקציות לאנשים עם מוגבלות".
import { useNavigate } from 'react-router'
import { Button, Card, Page } from '../ui/kit'

/** Update on every change to this page or to the site's accessibility. */
export const STATEMENT_UPDATED = '29.11.2026'

/** Who handles accessibility requests. Not decided yet: the team has to name a contact person before launch. */
export const accessibilityContact: { name: string; phone: string; email: string } | null = null

const H = ({ children }: { children: string }) => <h2 className="text-lg font-semibold mt-6 mb-2">{children}</h2>

export function AccessibilityStatement() {
  const navigate = useNavigate()
  return (
    <Page title="הצהרת נגישות" lead="אנחנו רוצים שכל מי שמשתמש ביומי, מטופלים ומטפלים, יוכל לעשות זאת בקלות ובעצמאות.">
      <Card>
        <p className="mb-2">
          <strong>מצב האתר:</strong> יומי נמצא בשלב הדגמה ופיתוח. ההצהרה מתארת את המצב הנוכחי ותתעדכן לפני הפתיחה לציבור.
        </p>

        <H>רמת הנגישות</H>
        <p>
          האתר נבנה לפי תקן ישראלי 5568 חלק 1, שמאמץ את הנחיות הנגישות הבינלאומיות (WCAG 2.1), ברמה AA.
          האתר עוד לא עבר בדיקת נגישות מלאה, ולכן איננו מצהירים כרגע על עמידה מלאה בתקן.
        </p>

        <H>מה עשינו כדי להנגיש</H>
        <ul className="list-disc ps-5 space-y-1">
          <li>אפשר להפעיל את כל האתר במקלדת, וסימון המיקוד גלוי.</li>
          <li>קישור ״דילוג לתוכן הראשי״ בראש כל עמוד.</li>
          <li>ניגודיות טקסט של 4.5:1 לפחות, ואזורי לחיצה של 44 על 44 פיקסלים לפחות.</li>
          <li>שדות טפסים מסומנים בתוויות, והודעות שגיאה ושמירה מוקראות לקוראי מסך.</li>
          <li>בחירה אף פעם לא מסומנת בצבע בלבד, אלא גם בסימן ובמילה.</li>
          <li>האתר בעברית ומימין לשמאל, ומתאים לטלפון ולמחשב.</li>
          <li>האתר מכבד את הגדרת המערכת להפחתת תנועה.</li>
          <li>בכל שינוי באתר רצה בדיקה אוטומטית (axe) מול כללי WCAG 2.1 AA.</li>
        </ul>

        <H>איך משתמשים בתפריט הנגישות</H>
        <p className="mb-2">
          בראש כל עמוד יש כפתור עם סמל הנגישות (דמות אדם). אפשר לפתוח אותו בלחיצה או במקלדת (Tab ואז Enter), ולסגור אותו במקש Esc. בתפריט אפשר:
        </p>
        <ul className="list-disc ps-5 space-y-1">
          <li>להגדיל את הטקסט עד 150%.</li>
          <li>להפעיל ניגודיות גבוהה.</li>
          <li>להדגיש את כל הקישורים בקו תחתון.</li>
          <li>לעבור לגופן פשוט וקריא יותר.</li>
          <li>לעצור אנימציות ומעברים.</li>
        </ul>
        <p className="mt-2">
          ההגדרות נשמרות רק בדפדפן שבו בחרתם בהן ולא נשלחות לשום מקום. אפשר גם להגדיל את התצוגה בדפדפן עצמו (Ctrl ו־+).
        </p>

        <H>מה עוד לא נגיש</H>
        <ul className="list-disc ps-5 space-y-1">
          <li>האתר עוד לא נבדק עם קוראי מסך במכשירים אמיתיים, ועוד לא עבר בדיקה ידנית מלאה של מומחה נגישות.</li>
          <li>״כלי ההדגמה״ בתחתית העמוד מיועדים לצוות בלבד ויוסרו לפני הפתיחה לציבור.</li>
        </ul>
        <p className="mt-2">
          אם נתקלתם בחלק באתר שאינו נגיש עבורכם, נשמח לשמוע ולעזור לקבל את המידע או את השירות בדרך אחרת. פרטי הפנייה מופיעים בהמשך.
        </p>

        <H>פניות בנושא נגישות</H>
        {accessibilityContact ? (
          <dl className="space-y-1">
            <div><dt className="inline font-medium">רכז/ת נגישות: </dt><dd className="inline">{accessibilityContact.name}</dd></div>
            <div><dt className="inline font-medium">טלפון: </dt><dd className="inline"><a className="text-primary underline" href={`tel:${accessibilityContact.phone}`}>{accessibilityContact.phone}</a></dd></div>
            <div><dt className="inline font-medium">אימייל: </dt><dd className="inline"><a className="text-primary underline" href={`mailto:${accessibilityContact.email}`}>{accessibilityContact.email}</a></dd></div>
          </dl>
        ) : (
          <p data-testid="contact-undecided" className="rounded-md border-2 border-dashed border-outline p-3">
            <strong>לא הוכרע:</strong> פרטי הקשר של האחראי על הנגישות עוד לא נקבעו, ויתווספו כאן לפני הפתיחה לציבור.
          </p>
        )}

        <p className="mt-6 text-sm text-muted">ההצהרה עודכנה לאחרונה ב־{STATEMENT_UPDATED}.</p>
      </Card>
      <div className="mt-6">
        <Button variant="secondary" onClick={() => navigate(-1)}>חזרה</Button>
      </div>
    </Page>
  )
}
