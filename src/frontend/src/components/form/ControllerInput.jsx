import React, { forwardRef } from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import dayjs from "dayjs";

const ControllerInput = forwardRef(
  ({ label, type = "text", error, value, onChange, ...props }, ref) => {
    return (
      <div className="form-group mb-3">
        {label && (
          <label className="form-label fw-semibold mb-1">
            {label}
          </label>
        )}

        {type === "date" ? (
          <DatePicker
            selected={value ? new Date(value) : null}
            onChange={(date) =>
              onChange(dayjs(date).format("YYYY-MM-DD"))
            }
            dateFormat="dd/MM/yyyy"
            placeholderText="DD/MM/YYYY"
            wrapperClassName="w-100"
            className={`form-control w-100 ${error ? "is-invalid" : ""}`}
          />
        ) : (
          <input
            type={type}
            className={`form-control ${error ? "is-invalid" : ""}`}
            ref={ref}
            value={value || ""}
            onChange={onChange}
            {...props}
          />
        )}

        {error && (
          <div className="text-danger mt-1">
            {error}
          </div>
        )}
      </div>
    );
  }
);

export default ControllerInput;