import {setAnalytics} from './tags';
import {readChoice} from './attribution';

type LabEvent = {
  event: 'page_view' | 'form_start' | 'generate_lead';
  event_id: string;
  simulated: true;
  page_path: string;
  form_id: 'demo_request' | null;
};
declare global {
  interface Window { dataLayer?: unknown[] }
}

// One instance per mounted page. A storage failure must never block the form.
export function measurement(internal=false) {
  let enabled = false;
  let viewed = false;
  let started = false;
  let generation = 0;

  function push(event: LabEvent['event'], id?: string) {
    try {
      if (!enabled || readChoice(localStorage) !== 'granted') return false;
      const item: LabEvent = {
        event, event_id: id ?? crypto.randomUUID(), simulated: true,
        page_path: window.location.pathname,
        form_id: event === 'page_view' ? null : 'demo_request',
      };
      (window.dataLayer ??= []).push(item);
      return true;
    } catch { return false; }
  }

  return {
    consent(granted: boolean) {
      if (!granted) generation++;
      enabled = granted;
      if(!internal)setAnalytics(granted);
      if (!viewed) viewed = push('page_view');
    },
    input() {
      if (!started) started = push('form_start');
    },
    submission() {
      const atSubmit = generation;
      const eligible = enabled;
      let reported = false;
      return (id: string) => {
        if (!reported && eligible && atSubmit === generation && id) {
          reported = push('generate_lead', id);
        }
      };
    },
    resetForm() { started = false; }
  };
}
