import { Controller } from "react-hook-form";

const DateInput = ({ control, name, label }) => (
  <Controller
    name={name}
    control={control}
    render={({ field, fieldState }) => (
      <ControllerInput
        label={label}
        type="date"
        {...field}
        error={fieldState.error?.message}
      />
    )}
  />
);

export default DateInput;