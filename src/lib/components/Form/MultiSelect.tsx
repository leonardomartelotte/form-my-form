import { useCallback, useEffect, useRef, useState } from "react";
import type { ChangeEvent, FocusEvent, KeyboardEvent } from "react";
import type { MultiSelectField } from "../../types";
import useClickOutside from "../../composables/useClickOutside";
import FieldShell, { errorId, labelId } from "./FieldShell";
import type { FieldProps } from "./FieldShell";

interface MultiSelectProps extends FieldProps<MultiSelectField, string[]> {
  defaultPlaceholder: string;
}

export default function MultiSelect({
  field,
  value,
  error,
  onChange,
  onBlur,
  defaultPlaceholder,
}: MultiSelectProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [focusFirstOption, setFocusFirstOption] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionsRef = useRef<HTMLDivElement>(null);
  const closeDropdown = useCallback(() => setDropdownOpen(false), []);
  const placeholder = field.placeholder ?? defaultPlaceholder;
  const optionsId = `${field.id}-options`;

  useClickOutside(containerRef, closeDropdown);

  useEffect(() => {
    if (dropdownOpen && focusFirstOption) {
      optionsRef.current?.querySelector("input")?.focus();
      setFocusFirstOption(false);
    }
  }, [dropdownOpen, focusFirstOption]);

  const toggleOption = (event: ChangeEvent<HTMLInputElement>) => {
    const optionValue = event.currentTarget.value;
    const nextValue = value.includes(optionValue)
      ? value.filter((selected) => selected !== optionValue)
      : [...value, optionValue];
    onChange(field.name, nextValue);
  };

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setDropdownOpen(true);
      setFocusFirstOption(true);
    }
  };

  const handleOptionsKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const inputs = Array.from(
      event.currentTarget.querySelectorAll<HTMLInputElement>("input"),
    );
    const current = inputs.findIndex((input) => input === event.target);
    const step = event.key === "ArrowDown" ? 1 : -1;
    inputs[(current + step + inputs.length) % inputs.length]?.focus();
  };

  const handleContainerKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && dropdownOpen) {
      event.preventDefault();
      setDropdownOpen(false);
      triggerRef.current?.focus();
    }
  };

  const handleContainerBlur = (event: FocusEvent<HTMLDivElement>) => {
    // A null relatedTarget usually means a click on something that does not
    // take focus (for example a checkbox in Safari); click-outside handles it.
    if (
      !event.relatedTarget ||
      event.currentTarget.contains(event.relatedTarget)
    ) {
      return;
    }
    setDropdownOpen(false);
    onBlur(field.name);
  };

  return (
    <FieldShell error={error} fieldId={field.id} label={field.label}>
      <div
        className={`fmf-multi-select${error ? " fmf-multi-select--invalid" : ""}`}
        onBlur={handleContainerBlur}
        onKeyDown={handleContainerKeyDown}
        ref={containerRef}
      >
        <button
          aria-controls={dropdownOpen ? optionsId : undefined}
          aria-describedby={error ? errorId(field.id) : undefined}
          aria-expanded={dropdownOpen}
          aria-invalid={Boolean(error)}
          aria-labelledby={
            field.label ? `${labelId(field.id)} ${field.id}` : undefined
          }
          aria-required={field.isRequired}
          className="fmf-multi-select-trigger"
          id={field.id}
          onClick={() => setDropdownOpen((open) => !open)}
          onKeyDown={handleTriggerKeyDown}
          ref={triggerRef}
          type="button"
        >
          <span>
            {placeholder}
            {value.length > 0 && ` (${value.length})`}
          </span>
          <span
            aria-hidden="true"
            className={`fmf-arrow${dropdownOpen ? " fmf-arrow--open" : ""}`}
          >
            ▾
          </span>
        </button>
        {dropdownOpen && (
          <div
            aria-label={field.label ?? placeholder}
            className="fmf-multi-select-options"
            id={optionsId}
            onKeyDown={handleOptionsKeyDown}
            ref={optionsRef}
            role="group"
          >
            {field.options.map((option) => (
              <label className="fmf-multi-select-option" key={option.value}>
                <input
                  checked={value.includes(option.value)}
                  name={field.name}
                  onChange={toggleOption}
                  type="checkbox"
                  value={option.value}
                />
                {option.text}
              </label>
            ))}
          </div>
        )}
      </div>
    </FieldShell>
  );
}
