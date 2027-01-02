'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Locale } from '@/i18n/config';
import { TurnstileField } from '@/components/TurnstileField';

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? '';
const THEMES = ['career', 'entrepreneurship', 'healthcare'] as const;
const LANGUAGES = ['en', 'fr', 'de'] as const;

type Theme = (typeof THEMES)[number];
type Language = (typeof LANGUAGES)[number];
type FormValues = {
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  organization: string;
  theme: Theme | '';
  talkTitle: string;
  talkSummary: string;
  languages: Language[];
  linkedinUrl: string;
  cvUrl: string;
  relatedContentUrl: string;
  privacyAcknowledged: boolean;
  newsletterOptIn: boolean;
};

const EMPTY_FORM: FormValues = {
  firstName: '', lastName: '', email: '', role: '', organization: '', theme: '',
  talkTitle: '', talkSummary: '', languages: [], linkedinUrl: '', cvUrl: '',
  relatedContentUrl: '', privacyAcknowledged: false, newsletterOptIn: false,
};

const COPY = {
  en: {
    eyebrow: 'Share what moved you forward', title: 'Ready to help others level up?', intro: 'Your experience can help someone take a decisive next step. Share what you have learned, the lessons from your journey and practical advice to help our community grow their career or business in Germany.',
    themesTitle: 'Bring your experience to the stage', themes: [
      ['Career Development', 'Access to employment, career growth, leadership and skills.'],
      ['Entrepreneurship & Business', 'Starting a business, growing an activity and entrepreneurial lessons.'],
      ['Health Care Excellence', 'Career journeys, perspectives and growth in healthcare professions.'],
    ], cta: 'Propose a talk', formTitle: 'Your speaker application', step: 'Step', of: 'of', next: 'Continue', back: 'Back', send: 'Send my application', sending: 'Sending…',
    steps: ['Your profile', 'Your talk', 'Let us get to know you'], firstName: 'First name', lastName: 'Last name', email: 'Email address', role: 'Current role / profession', organization: 'Company or organization', theme: 'Main topic', choose: 'Choose a topic', titleField: 'Working title of your talk', summary: 'Tell us about your talk', summaryPrompt: 'What would you like to talk about, who is it for, and what are three practical ideas or actions the audience will take away?', summaryWords: 'Please answer in 100-200 words.', importance: 'A strong career story alone does not make a strong talk. We need to understand what the audience will take away.', languages: 'Talk language(s)', linkedin: 'LinkedIn profile URL (optional)', cv: 'CV URL (optional)', related: 'Previous talk or relevant content (optional)', privacy: 'I have read the Privacy Policy and understand how my application data will be used to review my speaker proposal.', newsletter: 'I would also like to receive the Level Up in Germany newsletter. (Optional)', privacyInfo: 'We will use your details only to assess and follow up on this speaker application. Newsletter consent is optional and separate.', privacyLink: 'Privacy Policy',
    required: 'Please complete all required fields.', wordError: 'Your talk description must be between 100 and 200 words.', linkError: 'Please provide a valid LinkedIn profile or CV URL.', submitError: 'We could not submit your application. Your answers are still here - please try again.', captchaError: 'Please complete the security check.',
    thanksTitle: 'Thank you - your application has been received!', thanksBody: 'Our team will review your profile and talk proposal. You will hear from us by email about the next steps.', emailSent: 'A confirmation email has just been sent to you.', emailFailed: 'Your application is safely recorded, but we could not send the confirmation email. Our team will follow up with you.',
    requiredMark: '* Required',
  },
  fr: {
    eyebrow: 'Partagez ce qui vous a fait avancer', title: 'Ready to help others level up?', intro: 'Votre expérience peut aider quelqu’un à franchir une étape décisive. Partagez vos connaissances, les leçons de votre parcours et des conseils concrets pour aider notre communauté à avancer dans sa carrière ou son projet entrepreneurial en Allemagne.',
    themesTitle: 'Votre expérience a sa place sur scène', themes: [
      ['Career Development', 'Accès à l’emploi, évolution professionnelle, leadership et compétences.'],
      ['Entrepreneurship & Business', 'Création d’entreprise, développement d’activité et expérience entrepreneuriale.'],
      ['Health Care Excellence', 'Parcours, perspectives et évolution de carrière dans les métiers de la santé.'],
    ], cta: 'Proposer une intervention', formTitle: 'Votre candidature Speaker', step: 'Étape', of: 'sur', next: 'Continuer', back: 'Retour', send: 'Envoyer ma candidature', sending: 'Envoi…',
    steps: ['Votre profil', 'Votre intervention', 'Pour mieux vous connaître'], firstName: 'Prénom', lastName: 'Nom', email: 'Adresse e-mail', role: 'Métier ou fonction actuelle', organization: 'Entreprise ou organisation', theme: 'Axe principal', choose: 'Choisissez un thème', titleField: 'Titre provisoire de l’intervention', summary: 'Présentez votre intervention', summaryPrompt: 'Quel sujet souhaitez-vous aborder, à qui s’adresse-t-il et quelles sont les trois idées ou actions concrètes que le public pourra en retenir ?', summaryWords: 'Répondez en 100 à 200 mots.', importance: 'Un bon parcours ne suffit pas à faire une bonne intervention. Il faut comprendre ce que le public va en retirer.', languages: 'Langue(s) d’intervention', linkedin: 'Lien vers votre profil LinkedIn (facultatif)', cv: 'Lien vers votre CV (facultatif)', related: 'Intervention précédente ou contenu pertinent (facultatif)', privacy: 'J’ai lu la politique de confidentialité et je comprends comment mes données seront utilisées pour étudier ma candidature Speaker.', newsletter: 'Je souhaite également recevoir la newsletter Level Up in Germany. (Facultatif)', privacyInfo: 'Vos informations serviront uniquement à étudier votre candidature et à vous recontacter. L’inscription à la newsletter est facultative et séparée.', privacyLink: 'Politique de confidentialité',
    required: 'Veuillez remplir tous les champs obligatoires.', wordError: 'La présentation doit contenir entre 100 et 200 mots.', linkError: 'Veuillez fournir un lien LinkedIn ou CV valide.', submitError: 'Votre candidature n’a pas pu être envoyée. Vos réponses sont conservées ici : réessayez.', captchaError: 'Veuillez effectuer la vérification de sécurité.',
    thanksTitle: 'Merci, votre candidature a bien été reçue !', thanksBody: 'Notre équipe va étudier votre profil et votre proposition d’intervention. Vous recevrez prochainement un retour par e-mail concernant les prochaines étapes.', emailSent: 'Un e-mail de confirmation vient de vous être envoyé.', emailFailed: 'Votre candidature est bien enregistrée, mais l’e-mail de confirmation n’a pas pu être envoyé. Notre équipe reviendra vers vous.',
    requiredMark: '* Obligatoire',
  },
  de: {
    eyebrow: 'Teile, was dich weitergebracht hat', title: 'Ready to help others level up?', intro: 'Deine Erfahrungen können anderen dabei helfen, den nächsten entscheidenden Schritt zu machen. Teile dein Wissen, die Erkenntnisse aus deinem Weg und praktische Tipps für die berufliche oder unternehmerische Entwicklung in Deutschland.',
    themesTitle: 'Deine Erfahrung gehört auf die Bühne', themes: [
      ['Career Development', 'Berufseinstieg, Karriereentwicklung, Führung und Kompetenzen.'],
      ['Entrepreneurship & Business', 'Unternehmensgründung, Geschäftsentwicklung und unternehmerische Erfahrungen.'],
      ['Health Care Excellence', 'Berufswege, Perspektiven und Karriereentwicklung im Gesundheitswesen.'],
    ], cta: 'Vortrag vorschlagen', formTitle: 'Deine Speaker-Bewerbung', step: 'Schritt', of: 'von', next: 'Weiter', back: 'Zurück', send: 'Bewerbung senden', sending: 'Wird gesendet…',
    steps: ['Dein Profil', 'Dein Vortrag', 'Lerne uns kennen'], firstName: 'Vorname', lastName: 'Nachname', email: 'E-Mail-Adresse', role: 'Aktuelle Position / Beruf', organization: 'Unternehmen oder Organisation', theme: 'Hauptthema', choose: 'Thema auswählen', titleField: 'Vorläufiger Vortragstitel', summary: 'Beschreibe deinen Vortrag', summaryPrompt: 'Welches Thema möchtest du vorstellen, an wen richtet es sich und welche drei konkreten Ideen oder Maßnahmen nimmt das Publikum mit?', summaryWords: 'Bitte antworte in 100-200 Wörtern.', importance: 'Ein beeindruckender Lebenslauf allein ergibt noch keinen guten Vortrag. Wir möchten verstehen, was das Publikum daraus mitnimmt.', languages: 'Vortragssprache(n)', linkedin: 'LinkedIn-Profil-URL (optional)', cv: 'Lebenslauf-URL (optional)', related: 'Früherer Vortrag oder relevante Inhalte (optional)', privacy: 'Ich habe die Datenschutzerklärung gelesen und verstanden, wie meine Bewerbungsdaten zur Prüfung meines Speaker-Vorschlags verwendet werden.', newsletter: 'Ich möchte zusätzlich den Level Up in Germany Newsletter erhalten. (Optional)', privacyInfo: 'Deine Daten verwenden wir ausschließlich zur Prüfung deiner Bewerbung und zur Kontaktaufnahme. Die Newsletter-Anmeldung ist freiwillig und separat.', privacyLink: 'Datenschutzerklärung',
    required: 'Bitte fülle alle Pflichtfelder aus.', wordError: 'Die Beschreibung muss zwischen 100 und 200 Wörter enthalten.', linkError: 'Bitte gib eine gültige LinkedIn- oder Lebenslauf-URL an.', submitError: 'Die Bewerbung konnte nicht gesendet werden. Deine Angaben sind noch vorhanden - bitte versuche es erneut.', captchaError: 'Bitte schließe die Sicherheitsprüfung ab.',
    thanksTitle: 'Vielen Dank - deine Bewerbung ist eingegangen!', thanksBody: 'Unser Team prüft dein Profil und deinen Vortragsvorschlag. Du erhältst in Kürze eine E-Mail mit den nächsten Schritten.', emailSent: 'Eine Bestätigungs-E-Mail wurde gerade an dich gesendet.', emailFailed: 'Deine Bewerbung wurde gespeichert, aber die Bestätigungs-E-Mail konnte nicht gesendet werden. Unser Team meldet sich bei dir.',
    requiredMark: '* Pflichtfeld',
  },
} as const;

const themeKeys: Record<Theme, number> = { career: 0, entrepreneurship: 1, healthcare: 2 };
const wordCountOf = (value: string) => value.trim().split(/\s+/).filter(Boolean).length;

export function SpeakerApplicationForm({ locale }: { locale: Locale }) {
  const t = COPY[locale];
  const [values, setValues] = useState<FormValues>(EMPTY_FORM);
  const [draftHydrated, setDraftHydrated] = useState(false);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileKey, setTurnstileKey] = useState(0);
  const [website, setWebsite] = useState('');
  const [submissionKey, setSubmissionKey] = useState<string | null>(null);
  const submitLock = useRef(false);
  const words = useMemo(() => wordCountOf(values.talkSummary), [values.talkSummary]);

  const setField = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  const validateStep = (currentStep: number) => {
    const issues: string[] = [];
    if (currentStep === 0) {
      if (!values.firstName.trim() || !values.lastName.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim()) || !values.role.trim()) issues.push(t.required);
    } else if (currentStep === 1) {
      if (!values.theme || !values.talkTitle.trim() || values.languages.length === 0) issues.push(t.required);
      if (words < 100 || words > 200) issues.push(t.wordError);
    } else {
      if (!values.privacyAcknowledged) issues.push(t.required);
      const validUrl = (value: string) => {
        if (!value.trim()) return true;
        try { return new URL(value).protocol === 'https:'; } catch { return false; }
      };
      if (!validUrl(values.linkedinUrl) || !validUrl(values.cvUrl) || !validUrl(values.relatedContentUrl)) issues.push(t.linkError);
    }
    setErrors(issues);
    return issues.length === 0;
  };

  const updateText = (key: keyof FormValues) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setField(key, event.target.value as never);
  };

  async function submitApplication(event: React.FormEvent) {
    event.preventDefault();
    if (!validateStep(2) || submitLock.current) return;
    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setErrors([t.captchaError]);
      return;
    }
    submitLock.current = true;
    setSubmitting(true);
    setErrors([]);
    let succeeded = false;
    const key = submissionKey ?? crypto.randomUUID();
    setSubmissionKey(key);
    try { window.sessionStorage.setItem('speaker-application-key', key); } catch { /* session storage may be disabled */ }
    try {
      const response = await fetch('/api/speaker-applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, email: values.email.trim().toLowerCase(), locale, submissionKey: key, turnstileToken, website }),
      });
      const data = await response.json();
      if (!response.ok) {
        setErrors([typeof data.error === 'string' ? data.error : t.submitError]);
        return;
      }
      if (data.stored !== true) {
        setErrors([t.submitError]);
        return;
      }
      setEmailSent(Boolean(data.emailSent));
      setSubmitted(true);
      succeeded = true;
      try {
        window.sessionStorage.removeItem('speaker-application-key');
        window.sessionStorage.removeItem('speaker-application-draft');
      } catch { /* session storage may be disabled */ }
    } catch {
      setErrors([t.submitError]);
    } finally {
      // A Turnstile token is single-use, even when the submission itself failed.
      if (!succeeded && TURNSTILE_SITE_KEY) {
        setTurnstileToken(null);
        setTurnstileKey((current) => current + 1);
      }
      submitLock.current = false;
      setSubmitting(false);
    }
  }

  const inputClass = 'mt-2 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-brand-dark outline-none transition placeholder:text-gray-400 focus:border-transparent focus:ring-2 focus:ring-primary';
  const labelClass = 'block text-sm font-medium text-brand-dark';
  const externalLinkAttrs = { target: '_blank', rel: 'noopener noreferrer' };

  useEffect(() => {
    try {
      setSubmissionKey(window.sessionStorage.getItem('speaker-application-key'));
      const draft = window.sessionStorage.getItem('speaker-application-draft');
      if (draft) {
        const parsed = JSON.parse(draft) as Partial<FormValues>;
        setValues({ ...EMPTY_FORM, ...parsed, languages: Array.isArray(parsed.languages) ? parsed.languages.filter((language): language is Language => LANGUAGES.includes(language as Language)) : [] });
      }
    } catch {
      // Session storage is optional; the in-memory key still protects ordinary retries.
    } finally {
      setDraftHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!draftHydrated || submitted) return;
    try { window.sessionStorage.setItem('speaker-application-draft', JSON.stringify(values)); } catch { /* session storage may be disabled */ }
  }, [draftHydrated, submitted, values]);

  return (
    <div id="speaker-application" className="scroll-mt-24">
      {submitted ? (
        <section role="status" className="mx-auto max-w-2xl rounded-2xl bg-white/95 p-8 text-center shadow-2xl backdrop-blur-sm sm:p-12">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-3xl text-emerald-700">✓</span>
          <h2 className="mt-6 font-display text-3xl font-semibold text-brand-dark sm:text-4xl">{t.thanksTitle}</h2>
          <p className="mx-auto mt-4 max-w-xl leading-relaxed text-gray-600">{t.thanksBody}</p>
          <p className={`mt-5 rounded-xl px-4 py-3 text-sm ${emailSent ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'}`}>
            {emailSent ? t.emailSent : t.emailFailed}
          </p>
        </section>
      ) : (
        <form onSubmit={submitApplication} noValidate className="mx-auto max-w-3xl overflow-hidden rounded-2xl bg-white/95 shadow-2xl backdrop-blur-sm">
          <div className="border-b border-gray-100 bg-[#faf8f4] px-5 py-6 sm:px-9 sm:py-8">
            <h1 className="font-display text-3xl font-semibold text-brand-dark sm:text-4xl">{t.formTitle}</h1>
            <div className="mt-5 flex items-center justify-between gap-3">
              {t.steps.map((name, index) => (
                <div key={name} className="flex min-w-0 flex-1 items-center gap-2">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${index <= step ? 'bg-primary text-white' : 'bg-gray-200 text-gray-500'}`}>{index + 1}</span>
                  <span className={`hidden truncate text-xs font-semibold sm:block ${index === step ? 'text-brand-dark' : 'text-gray-400'}`}>{name}</span>
                  {index < 2 && <span className={`h-px flex-1 ${index < step ? 'bg-primary' : 'bg-gray-200'}`} />}
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-gray-500">{t.step} {step + 1} {t.of} 3 · {t.steps[step]}</p>
          </div>

          <div className="space-y-5 px-5 py-7 sm:px-9 sm:py-9">
            {step === 0 && (
              <>
                <div className="grid gap-5 sm:grid-cols-2">
                  <label className={labelClass}>{t.firstName} *<input autoComplete="given-name" required maxLength={100} value={values.firstName} onChange={updateText('firstName')} className={inputClass} /></label>
                  <label className={labelClass}>{t.lastName} *<input autoComplete="family-name" required maxLength={100} value={values.lastName} onChange={updateText('lastName')} className={inputClass} /></label>
                </div>
                <label className={labelClass}>{t.email} *<input type="email" autoComplete="email" required maxLength={254} value={values.email} onChange={updateText('email')} className={inputClass} /></label>
                <label className={labelClass}>{t.role} *<input required maxLength={160} value={values.role} onChange={updateText('role')} className={inputClass} /></label>
                <label className={labelClass}>{t.organization}<input autoComplete="organization" maxLength={180} value={values.organization} onChange={updateText('organization')} className={inputClass} /></label>
              </>
            )}

            {step === 1 && (
              <>
                <label className={labelClass}>{t.theme} *<select required value={values.theme} onChange={(event) => setField('theme', event.target.value as Theme | '')} className={inputClass}><option value="">{t.choose}</option>{THEMES.map((theme) => <option key={theme} value={theme}>{t.themes[themeKeys[theme]][0]}</option>)}</select></label>
                <label className={labelClass}>{t.titleField} *<input required maxLength={180} value={values.talkTitle} onChange={updateText('talkTitle')} className={inputClass} /></label>
                <label className={labelClass}>{t.summary} *
                  <span className="mt-2 block rounded-xl border-l-4 border-accent bg-accent/10 p-4 text-sm leading-relaxed text-brand-dark">{t.summaryPrompt}<span className="mt-2 block font-semibold">{t.summaryWords}</span></span>
                  <textarea required rows={7} maxLength={3000} value={values.talkSummary} onChange={updateText('talkSummary')} className={`${inputClass} resize-y`} />
                  <span className={`mt-1 block text-right text-xs ${words < 100 || words > 200 ? 'text-amber-700' : 'text-emerald-700'}`}>{words} / 200 {locale === 'fr' ? 'mots' : locale === 'de' ? 'Wörter' : 'words'}</span>
                  <span className="mt-2 block text-xs font-semibold leading-relaxed text-primary">{t.importance}</span>
                </label>
                <fieldset>
                  <legend className={labelClass}>{t.languages} *</legend>
                  <div className="mt-2 flex flex-wrap gap-3">{LANGUAGES.map((language) => <label key={language} className="inline-flex items-center gap-2 rounded-full border border-gray-300 px-4 py-2 text-sm text-brand-dark"><input type="checkbox" checked={values.languages.includes(language)} onChange={(event) => setField('languages', event.target.checked ? [...values.languages, language] : values.languages.filter((item) => item !== language))} className="accent-primary" />{language.toUpperCase()}</label>)}</div>
                </fieldset>
              </>
            )}

            {step === 2 && (
              <>
                <div className="grid gap-5 sm:grid-cols-2">
                  <label className={labelClass}>{t.linkedin}<input type="url" inputMode="url" placeholder="https://www.linkedin.com/in/…" value={values.linkedinUrl} onChange={updateText('linkedinUrl')} className={inputClass} /></label>
                  <label className={labelClass}>{t.cv}<input type="url" inputMode="url" placeholder="https://…" value={values.cvUrl} onChange={updateText('cvUrl')} className={inputClass} /></label>
                </div>
                <label className={labelClass}>{t.related}<input type="url" inputMode="url" placeholder="https://…" value={values.relatedContentUrl} onChange={updateText('relatedContentUrl')} className={inputClass} /></label>
                <div className="space-y-4 rounded-xl bg-[#faf8f4] p-4 sm:p-5">
                  <p className="text-sm leading-relaxed text-gray-600">{t.privacyInfo} <Link href={`/${locale}/privacy`} {...externalLinkAttrs} className="font-semibold text-primary underline underline-offset-2">{t.privacyLink}</Link>.</p>
                  <label className="flex items-start gap-3 text-sm leading-relaxed text-brand-dark"><input type="checkbox" required checked={values.privacyAcknowledged} onChange={(event) => setField('privacyAcknowledged', event.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-primary" /><span>{t.privacy} *</span></label>
                  <label className="flex items-start gap-3 border-t border-gray-200 pt-4 text-sm leading-relaxed text-gray-600"><input type="checkbox" checked={values.newsletterOptIn} onChange={(event) => setField('newsletterOptIn', event.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-primary" /><span>{t.newsletter}</span></label>
                </div>
                <label className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} /></label>
                {TURNSTILE_SITE_KEY && <TurnstileField key={turnstileKey} siteKey={TURNSTILE_SITE_KEY} onToken={setTurnstileToken} />}
              </>
            )}

            {errors.length > 0 && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{errors.map((error, index) => <p key={`${error}-${index}`}>{error}</p>)}</div>}

            <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
              {step > 0 ? <button type="button" onClick={() => { setErrors([]); setTurnstileToken(null); setStep((current) => current - 1); }} className="rounded-lg border border-gray-300 px-5 py-3 text-sm font-medium text-brand-dark transition hover:bg-gray-50">← {t.back}</button> : <span className="text-xs text-gray-400">{t.requiredMark}</span>}
              {step < 2 ? (
                <button type="button" onClick={() => { if (validateStep(step)) setStep((current) => current + 1); }} className="rounded-lg bg-primary px-6 py-3 text-sm font-medium text-white transition hover:bg-primary-light">{t.next} →</button>
              ) : (
                <button type="submit" disabled={submitting} className="rounded-lg bg-primary px-6 py-3 text-sm font-medium text-white transition hover:bg-primary-light disabled:cursor-not-allowed disabled:opacity-60">{submitting ? t.sending : t.send} →</button>
              )}
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
