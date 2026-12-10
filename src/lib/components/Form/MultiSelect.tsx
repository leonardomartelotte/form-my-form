import { useCallback, useEffect, useRef, useState } from "react";
import type { ChangeEvent, FocusEvent, KeyboardEvent } from "react";
import type { MultiSelectField } from "../../types";
import useClickOutside from "../../composables/useClickOutside";
import {
  dataFlag,
  moveOptionFocus,
  optionsId as getOptionsId,
  toggleValue,
} from "../../core";
import { usePart } from "./appearance";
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
  const part = usePart();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [focusFirstOption, setFocusFirstOption] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionsRef = useRef<HTMLDivElement>(null);
  const closeDropdown = useCallback(() => setDropdownOpen(false), []);
  const placeholder = field.placeholder ?? defaultPlaceholder;
  const optionsId = getOptionsId(field.id);

  useClickOutside(containerRef, closeDropdown);

  useEffect(() => {
    if (dropdownOpen && focusFirstOption) {
      optionsRef.current?.querySelector("input")?.focus();
      setFocusFirstOption(false);
    }
  }, [dropdownOpen, focusFirstOption]);

  const toggleOption = (event: ChangeEvent<HTMLInputElement>) => {
    onChange(field.name, toggleValue(value, event.currentTarget.value));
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
    moveOptionFocus(event.currentTarget, event.target, event.key);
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
    <FieldShell error={error} field={field} label={field.label}>
      <div
        {...part("multiSelect", [error && "fmf-multi-select--invalid"])}
        data-invalid={dataFlag(Boolean(error))}
        data-open={dataFlag(dropdownOpen)}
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
          {...part("multiSelectTrigger")}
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
            {...part("arrow", [dropdownOpen && "fmf-arrow--open"])}
          >
            ▾
          </span>
        </button>
        {dropdownOpen && (
          <div
            aria-label={field.label ?? placeholder}
            {...part("multiSelectOptions")}
            id={optionsId}
            onKeyDown={handleOptionsKeyDown}
            ref={optionsRef}
            role="group"
          >
            {field.options.map((option) => (
              <label
                {...part("multiSelectOption")}
                data-checked={dataFlag(value.includes(option.value))}
                key={option.value}
              >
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
