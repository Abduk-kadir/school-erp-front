import { Icon } from "@iconify/react/dist/iconify.js";
import "../../assets/css/formheaderfooter.css";

const footerNotes = [
  {
    icon: "mdi:file-document-multiple-outline",
    title: "Keep documents ready",
    text: "Have the student's certificates and photographs handy for the document upload step.",
  },
  {
    icon: "mdi:check-decagram-outline",
    title: "Check your details",
    text: "Enter names and contact details carefully before moving to the next step.",
  },
  {
    icon: "mdi:face-agent",
    title: "Need help?",
    text: "Contact the admission office for any assistance while filling this form.",
  },
];

/** Shared page footer for the 10-stage admission form. */
const FormStageFooter = () => (
  <footer className="fsf">
    <div className="form-stage-container">
      <div className="fsf-notes">
        {footerNotes.map((note) => (
          <div className="fsf-note" key={note.title}>
            <span className="fsf-note-icon">
              <Icon icon={note.icon} width="22" />
            </span>
            <div>
              <h2 className="fsf-note-title">{note.title}</h2>
              <p className="fsf-note-text">{note.text}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="fsf-bottom">
        <p className="fsf-copy">
          &copy; {new Date().getFullYear()} Digital Data System. All Rights Reserved.
        </p>
        <div className="fsf-links">
          <a href="/privacy-policy" target="_blank" rel="noopener noreferrer">
            Privacy Policy
          </a>
          <span className="fsf-divider" aria-hidden="true" />
          <span>
            Made by{" "}
            <a href="https://digitaldatasystem.in/" target="_blank" rel="noopener noreferrer">
              Digital Data System
            </a>
          </span>
        </div>
      </div>
    </div>
  </footer>
);

export default FormStageFooter;
