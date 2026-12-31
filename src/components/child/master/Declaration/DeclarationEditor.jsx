import { useState } from "react";
import ReactQuill from "react-quill";
import { Icon } from "@iconify/react/dist/iconify.js";
import "react-quill/dist/quill.snow.css";

const EDITOR_MODULES = {
  toolbar: [
    [{ header: [1, 2, 3, false] }],
    [{ size: ["small", false, "large", "huge"] }],
    ["bold", "italic", "underline", "strike"],
    [{ color: [] }, { background: [] }],
    [{ script: "sub" }, { script: "super" }],
    [{ list: "ordered" }, { list: "bullet" }],
    [{ indent: "-1" }, { indent: "+1" }],
    [{ align: [] }],
    ["blockquote"],
    ["link"],
    ["clean"],
  ],
};

const EDITOR_FORMATS = [
  "header",
  "size",
  "bold",
  "italic",
  "underline",
  "strike",
  "color",
  "background",
  "script",
  "list",
  "bullet",
  "indent",
  "align",
  "blockquote",
  "link",
];

const DeclarationEditor = ({
  onSave,
  disabled = false,
  heading = "Declaration Content",
  placeholder = "Write the declaration statement for the selected class...",
  hint = "Use the toolbar to format text, including color and highlight. Select a class before saving.",
  saveLabel = "Save Declaration",
  emptyMessage = "Declaration cannot be empty!",
}) => {
  const [content, setContent] = useState("");

  const handleSave = () => {
    if (!content.trim() || content === "<p><br></p>") {
      alert(emptyMessage);
      return;
    }
    if (onSave) {
      onSave(content);
    }
  };

  const handleClear = () => {
    setContent("");
  };

  return (
    <div className="declaration-editor-section">
      <div className="declaration-editor-heading">
        <span className="label-dot" />
        {heading}
      </div>

      <div className="declaration-editor-wrap">
        <ReactQuill
          theme="snow"
          value={content}
          onChange={setContent}
          modules={EDITOR_MODULES}
          formats={EDITOR_FORMATS}
          placeholder={placeholder}
        />
      </div>

      {hint ? <p className="declaration-editor-hint">{hint}</p> : null}

      <div className="declaration-editor-actions">
        <button
          type="button"
          className="btn btn-reset"
          onClick={handleClear}
          disabled={!content}
        >
          <Icon icon="solar:restart-bold-duotone" width="16" />
          Clear
        </button>
        <button
          type="button"
          className="btn btn-submit"
          onClick={handleSave}
          disabled={disabled}
        >
          <Icon icon="solar:diskette-bold-duotone" width="18" />
          {saveLabel}
        </button>
      </div>
    </div>
  );
};

export default DeclarationEditor;
