import { useLocale } from "next-intl";
import { localized } from "@/lib/content";
import type { Faq } from "@/lib/content/types";

/** Rows that open and close. The browser does it, so they work without JavaScript. */
export function Questions({ faqs }: { faqs: Faq[] }) {
  const locale = useLocale();
  return (
    <div className="rows mt-8 lg:mt-12">
      {faqs.map((faq) => {
        const question = localized(faq.question, locale);
        return (
          <details key={question} className="question">
            <summary className="row flex cursor-pointer items-center justify-between gap-6 py-4">
              <h3 className="type-subtitle">{question}</h3>
              <span aria-hidden="true" className="question-sign" />
            </summary>
            <p className="max-w-text pb-6">{localized(faq.answer, locale)}</p>
          </details>
        );
      })}
    </div>
  );
}
