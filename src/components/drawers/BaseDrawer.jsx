import { Loader2 } from 'lucide-react';
import Overlay from '../ui/Overlay';

/**
 * Standard right-side drawer: header with title and description, scrolling body, fixed footer.
 * size: 'sm' (400px), 'md' (540px), 'lg' (680px) or 'xl' (850px).
 * Footer: Cancel and Save by default. Pass formId to submit a <form> inside, or onSave for a click handler.
 * extra: content at the left of the footer (for example a Delete button). footer: replaces the footer. footer={false}: no footer.
 */
export default function BaseDrawer({ title, description, size = 'md', onClose, onSave, formId, saveLabel = 'Save', cancelLabel = 'Cancel', saving = false, saveDisabled = false, extra, footer, steps, children }) {
  const hasSave = Boolean(onSave || formId);
  const standard = (
    <>
      {extra ? <div className="row" style={{ marginRight: 'auto' }}>{extra}</div> : null}
      <button type="button" className="btn btn-secondary" disabled={saving} onClick={onClose}>{hasSave ? cancelLabel : 'Close'}</button>
      {hasSave ? (
        <button type={formId ? 'submit' : 'button'} form={formId} className="btn btn-primary" disabled={saving || saveDisabled} onClick={formId ? undefined : onSave}>
          {saving ? <Loader2 size={15} className="spin" /> : null}{saveLabel}
        </button>
      ) : null}
    </>
  );
  return (
    <Overlay size={size} title={title} subtitle={description} steps={steps} onClose={saving ? () => {} : onClose} footer={footer === false ? null : footer ?? standard}>
      {children}
    </Overlay>
  );
}
