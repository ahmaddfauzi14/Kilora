'use client';

import { useEffect, useRef } from 'react';

/**
 * Menyelaraskan aria-invalid dan aria-describedby dengan status validasi :user-invalid
 * serta mengumumkan error secara polite saat pengguna meninggalkan field.
 */
export function useFormAria(formRef) {
  const announcerRef = useRef(null);

  useEffect(() => {
    const form = formRef.current;
    if (!form) return;

    const supportsUserInvalid =
      typeof CSS !== 'undefined' && typeof CSS.supports === 'function'
        ? CSS.supports('selector(:user-invalid)')
        : true;

    const announcer = document.createElement('div');
    announcer.setAttribute('aria-live', 'polite');
    announcer.className = 'visually-hidden';
    document.body.append(announcer);
    announcerRef.current = announcer;

    let timerId;
    let announcedField = null;
    const dirtyState = new WeakMap();
    const flagged = new WeakSet();
    const announced = new WeakSet();

    const linkError = (el, shown) => {
      const errorId = el.dataset?.error;
      if (!errorId) return;
      const ids = (el.getAttribute('aria-describedby') || '')
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
      else el.removeAttribute('aria-describedby');
    };

    const announceError = (el) => {
      const errorId = el.dataset?.error;
      if (!errorId) return;
      const errorEl = document.getElementById(errorId);
      if (!errorEl) return;
      const labelText = el.labels?.[0]?.textContent?.replace(/\s+/g, ' ').trim() || '';
      const errText = errorEl.textContent?.replace(/\s+/g, ' ').trim() || '';
      clearTimeout(timerId);
      announcer.textContent = '';
      announcedField = el;
      timerId = setTimeout(() => {
        announcer.textContent = labelText ? `${labelText}: ${errText}` : errText;
      }, 450);
    };

    const syncElement = (el, shouldAnnounce = false) => {
      if (!el?.matches?.('input, select, textarea')) return;

      let isUserInvalid = false;
      if (supportsUserInvalid) {
        isUserInvalid = el.matches(':user-invalid');
      } else {
        const state = dirtyState.get(el);
        isUserInvalid = Boolean(state?.hasBlurred && !el.validity.valid);
        el.classList.toggle('user-invalid-fallback', isUserInvalid);
      }

      if (isUserInvalid) {
        if (shouldAnnounce && !announced.has(el)) {
          announceError(el);
          announced.add(el);
        }
        el.setAttribute('aria-invalid', 'true');
        linkError(el, true);
        flagged.add(el);
      } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
        el.setAttribute('aria-invalid', 'false');
        linkError(el, false);
        flagged.delete(el);
        announced.delete(el);
        if (announcedField === el) {
          clearTimeout(timerId);
          announcer.textContent = '';
        }
      }
    };

    form.querySelectorAll('input, select, textarea').forEach((el) => syncElement(el));

    const onBlur = (e) => {
      const el = e.target;
      if (!supportsUserInvalid && el?.matches?.('input, select, textarea')) {
        const st = dirtyState.get(el) || { hasInteracted: false, hasBlurred: false };
        st.hasBlurred = true;
        dirtyState.set(el, st);
      }
      syncElement(el, true);
    };

    const onInput = (e) => {
      const el = e.target;
      if (!supportsUserInvalid && el?.matches?.('input, select, textarea')) {
        const st = dirtyState.get(el) || { hasInteracted: false, hasBlurred: false };
        st.hasInteracted = true;
        dirtyState.set(el, st);
      }
      if (el?.hasAttribute?.('aria-invalid')) {
        syncElement(el, false);
      }
    };

    const onChange = (e) => {
      const el = e.target;
      if (!supportsUserInvalid && el?.matches?.('input, select, textarea')) {
        const st = dirtyState.get(el) || { hasInteracted: false, hasBlurred: false };
        st.hasInteracted = true;
        st.hasBlurred = true;
        dirtyState.set(el, st);
      }
      syncElement(el, true);
    };

    const onInvalid = (e) => {
      const el = e.target;
      if (!supportsUserInvalid && el?.matches?.('input, select, textarea')) {
        dirtyState.set(el, { hasInteracted: true, hasBlurred: true });
      }
      announced.add(el);
      syncElement(el, false);
    };

    const onReset = () => {
      setTimeout(() => {
        form.querySelectorAll('input, select, textarea').forEach((el) => {
          dirtyState.delete(el);
          el.classList.remove('user-invalid-fallback');
          syncElement(el, false);
        });
      });
    };

    form.addEventListener('blur', onBlur, true);
    form.addEventListener('input', onInput);
    form.addEventListener('change', onChange, true);
    form.addEventListener('invalid', onInvalid, true);
    form.addEventListener('reset', onReset, true);

    return () => {
      clearTimeout(timerId);
      form.removeEventListener('blur', onBlur, true);
      form.removeEventListener('input', onInput);
      form.removeEventListener('change', onChange, true);
      form.removeEventListener('invalid', onInvalid, true);
      form.removeEventListener('reset', onReset, true);
      announcer.remove();
    };
  }, [formRef]);

  /**
   * Memvalidasi form saat submit dan mengarahkan fokus ke field pertama yang invalid.
   */
  function validateBeforeSubmit() {
    const form = formRef.current;
    if (!form) return true;
    const valid = form.checkValidity();
    if (!valid) {
      const firstInvalid = form.querySelector(':invalid');
      firstInvalid?.focus();
    }
    return valid;
  }

  return { validateBeforeSubmit };
}
