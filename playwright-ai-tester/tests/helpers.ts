import { Page } from '@playwright/test';

/**
 * DISCOVERY — run this on a fresh form page BEFORE writing any fill() calls.
 *
 * Step 1: getMaxLimits() reads DOM maxLength attributes (hard upper bounds).
 * Step 2: triggerAndReadMinLimits() fills each visible text field with a single
 *         character, blurs it, then scrapes the inline alert/error messages that
 *         appear. This reveals the JS-enforced minimum lengths that are NOT
 *         present in the DOM and cannot be found via maxLength inspection alone.
 *
 * Workflow when writing a test for a complex form:
 *   1. Navigate to the form via MCP.
 *   2. Call getMaxLimits() via browser_evaluate — note every field with a maxLength.
 *   3. Call triggerAndReadMinLimits() via browser_evaluate — note every min-length warning.
 *   4. Only then write fill() calls using values that satisfy BOTH min and max.
 */

/**
 * Returns DOM-level max character limits for all inputs and textareas on the page.
 * Call this via page.evaluate() or MCP browser_evaluate before writing any fills.
 */
export async function getMaxLimits(page: Page) {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll('input, textarea')).map((el) => {
      const input = el as HTMLInputElement;
      return {
        label:
          input.labels?.[0]?.innerText?.trim() ||
          input.placeholder ||
          input.name ||
          input.id ||
          input.getAttribute('aria-label'),
        type: input.type,
        maxLength: input.maxLength > 0 ? input.maxLength : null,
        required: input.required,
      };
    })
  );
}

/**
 * Discovers JS-enforced minimum character limits that are invisible in the DOM.
 *
 * Fills every visible text input/textarea with a single character, waits for
 * inline validation alerts to render, then returns each field's label paired
 * with the error message. Look for patterns like "less than N characters" or
 * "less than N words" — those are your minimum constraints.
 *
 * NOTE: Call this on a fresh/empty form. Do NOT use in an actual test run —
 * it is a discovery/authoring tool only.
 */
export async function triggerAndReadMinLimits(page: Page) {
  await page.evaluate(() => {
    document.querySelectorAll('input[type="text"], textarea').forEach((el) => {
      const input = el as HTMLInputElement;
      if (!input.readOnly && !input.disabled && input.offsetParent !== null) {
        input.focus();
        const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype,
          'value',
        )?.set;
        nativeInputValueSetter?.call(input, 'x');
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        input.blur();
      }
    });
  });

  // Wait for validation messages to render
  await page.waitForTimeout(800);

  return page.evaluate(() => {
    const results: { label: string; error: string }[] = [];
    document.querySelectorAll('[role="alert"]').forEach((alert) => {
      const text = alert.textContent?.trim();
      if (text) {
        // Walk up to find the nearest labelled ancestor
        let el: Element | null = alert;
        let label = '';
        while (el && !label) {
          el = el.parentElement;
          const labelEl = el?.querySelector('label, [class*="label"], [class*="Label"]');
          label = labelEl?.textContent?.trim() || '';
        }
        results.push({ label, error: text });
      }
    });
    return results;
  });
}

/**
 * Fills a field (located by its label text) with text that satisfies the field's
 * maxlength DOM attribute. Silently truncates if the provided text is too long.
 *
 * For fields with JS-enforced MINIMUM lengths (not in DOM), you must pad your
 * test string to be at least that length before passing it here.
 */
export async function safeFill(page: Page, label: string, text: string) {
  const locator = page.getByLabel(label);
  const max = await locator.evaluate((el: HTMLInputElement) => el.maxLength);
  const value = max > 0 ? text.slice(0, max) : text;
  await locator.fill(value);
}
