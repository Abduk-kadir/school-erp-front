import DeclarationEditor from "../Declaration/DeclarationEditor";
import axios from "axios";
import baseURL from "../../../../utils/baseUrl";
import { Icon } from "@iconify/react/dist/iconify.js";
import "../../../../assets/css/mastercom.css";
import "../../../../assets/css/declaration.css";

const FormInstructionStatement = ({ onParentSubmit }) => {
  const handleSaveInstruction = async (htmlContent) => {
    try {
      await axios.post(`${baseURL}/api/form-instructions`, {
        instruction: htmlContent,
      });
      alert("Form instruction is saved successfully");
      onParentSubmit();
    } catch (err) {
      alert(err.response?.data?.message || "Form instruction saving error");
    }
  };

  return (
    <div className="chfi-wrapper declaration-wrapper mb-3">
      <div className="chfi-card">
        <div className="card-header">
          <div className="header-row">
            <span className="header-icon">
              <Icon icon="solar:document-text-bold-duotone" width="24" />
            </span>
            <div>
              <h5 className="card-title">Form Instruction</h5>
            </div>
          </div>
        </div>

        <div className="card-body">
          <div className="form-area declaration-form-area chfi-root">
            <DeclarationEditor
              onSave={handleSaveInstruction}
              heading="Instruction Content"
              placeholder="Write the form instruction..."
              hint="Use the toolbar to format text before saving."
              saveLabel="Save Instruction"
              emptyMessage="Instruction cannot be empty!"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default FormInstructionStatement;
