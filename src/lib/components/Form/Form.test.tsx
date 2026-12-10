import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Form from "./index";
import type { FormSetup, FormValues } from "../../types";

const setup: FormSetup = {
  title: "Test form",
  generalErrorMessage: "Please complete the form.",
  colors: { primary: "#123456" },
  fields: [
    {
      kind: "text",
      type: "text",
      id: "name",
      name: "name",
      placeholder: "Name",
      isRequired: true,
      regexPattern: /^.{3,}$/,
      errorMessage: "Enter at least three characters.",
    },
    {
      kind: "select",
      id: "country",
      name: "country",
      placeholder: "Country",
      isRequired: true,
      options: [{ text: "Canada", value: "ca" }],
    },
    {
      kind: "multi-select",
      id: "interests",
      name: "interests",
      placeholder: "Interests",
      options: [{ text: "Music", value: "music" }],
    },
    {
      kind: "option",
      id: "delivery",
      name: "delivery",
      title: "Delivery",
      options: [{ text: "Pickup", value: "pickup" }],
    },
    {
      kind: "button",
      id: "submit",
      caption: "Submit",
    },
  ],
};

afterEach(cleanup);

describe("Form", () => {
  it("uses configured colors and submits through the deprecated submittedData prop", () => {
    const submittedData = vi.fn();
    const { container } = render(
      <Form setup={setup} submittedData={submittedData} />,
    );

    expect(
      (container.firstChild as HTMLElement).style.getPropertyValue(
        "--form-primary",
      ),
    ).toBe("#123456");

    fireEvent.change(screen.getByPlaceholderText("Name"), {
      target: { value: "Morgan" },
    });
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "ca" },
    });
    fireEvent.click(screen.getByRole("button", { name: /interests/i }));
    fireEvent.click(screen.getByLabelText("Music"));
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    expect(submittedData).toHaveBeenCalledWith({
      name: "Morgan",
      country: "ca",
      interests: ["music"],
    });
  });

  it("prefills every field type and submits the initial values", () => {
    const submittedData = vi.fn();
    render(
      <Form
        setup={setup}
        initialValues={{
          name: "Morgan",
          country: "ca",
          interests: ["music"],
          delivery: "pickup",
        }}
        onSubmit={submittedData}
      />,
    );

    expect(screen.getByPlaceholderText("Name")).toHaveProperty(
      "value",
      "Morgan",
    );
    fireEvent.click(screen.getByRole("button", { name: /interests/i }));
    expect(screen.getByLabelText("Music")).toHaveProperty("checked", true);
    expect(screen.getByLabelText("Pickup")).toHaveProperty("checked", true);

    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    expect(submittedData).toHaveBeenCalledWith({
      name: "Morgan",
      country: "ca",
      interests: ["music"],
      delivery: "pickup",
    });
  });

  it("updates values when asynchronously loaded initial values change", () => {
    const submittedData = vi.fn();
    const { rerender } = render(
      <Form setup={setup} onSubmit={submittedData} />,
    );

    fireEvent.change(screen.getByPlaceholderText("Name"), {
      target: { value: "Draft" },
    });
    rerender(
      <Form
        setup={setup}
        initialValues={{ name: "Morgan", country: "ca" }}
        onSubmit={submittedData}
      />,
    );

    expect(screen.getByPlaceholderText("Name")).toHaveProperty(
      "value",
      "Morgan",
    );
    expect(screen.getByRole("combobox")).toHaveProperty("value", "ca");
  });

  it("shows field errors and does not submit invalid values", () => {
    const submittedData = vi.fn();
    render(<Form setup={setup} onSubmit={submittedData} />);

    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    expect(screen.getByRole("alert").textContent).toBe(
      "Please complete the form.",
    );
    expect(screen.getByText("Enter at least three characters.")).toBeTruthy();
    expect(submittedData).not.toHaveBeenCalled();
  });

  it("shows errors for required select, multi-select, and option fields", () => {
    const onSubmit = vi.fn();
    render(
      <Form
        setup={{
          title: "Choices",
          fields: [
            {
              kind: "select",
              id: "country",
              name: "country",
              isRequired: true,
              errorMessage: "Choose a country.",
              options: [{ text: "Canada", value: "ca" }],
            },
            {
              kind: "multi-select",
              id: "interests",
              name: "interests",
              isRequired: true,
              errorMessage: "Choose an interest.",
              options: [{ text: "Music", value: "music" }],
            },
            {
              kind: "option",
              id: "delivery",
              name: "delivery",
              title: "Delivery",
              isRequired: true,
              errorMessage: "Choose a delivery option.",
              options: [{ text: "Pickup", value: "pickup" }],
            },
            { kind: "button", id: "submit", caption: "Submit" },
          ],
        }}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    const select = screen.getByRole("combobox");
    expect(select.getAttribute("aria-invalid")).toBe("true");
    expect(
      document.getElementById(select.getAttribute("aria-describedby") ?? "")
        ?.textContent,
    ).toBe("Choose a country.");
    expect(screen.getByText("Choose an interest.")).toBeTruthy();
    expect(screen.getByText("Choose a delivery option.")).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("keeps typed values when the parent re-renders with equal initial values", () => {
    const onSubmit = vi.fn();
    const { rerender } = render(
      <Form
        setup={setup}
        initialValues={{ name: "Morgan" }}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.change(screen.getByPlaceholderText("Name"), {
      target: { value: "Draft" },
    });
    rerender(
      <Form
        setup={setup}
        initialValues={{ name: "Morgan" }}
        onSubmit={onSubmit}
      />,
    );

    expect(screen.getByPlaceholderText("Name")).toHaveProperty(
      "value",
      "Draft",
    );
  });

  it("associates visible labels and falls back to the placeholder as the name", () => {
    render(
      <Form
        setup={{
          title: "Labels",
          fields: [
            {
              kind: "text",
              type: "text",
              id: "full-name",
              name: "fullName",
              label: "Full name",
              placeholder: "Jane Doe",
            },
            {
              kind: "select",
              id: "country",
              name: "country",
              placeholder: "Country",
              options: [],
            },
          ],
        }}
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.getByLabelText("Full name").id).toBe("full-name");
    expect(screen.getByRole("combobox", { name: "Country" })).toBeTruthy();
    expect(screen.getByRole("form", { name: "Labels" })).toBeTruthy();
  });

  it("uses custom messages and the invalid message for pattern mismatches", () => {
    render(
      <Form
        setup={{
          title: "Messages",
          messages: {
            required: "Required!",
            invalid: "Wrong format!",
            general: "Fix the form!",
            selectPlaceholder: "Pick one",
          },
          fields: [
            {
              kind: "text",
              type: "text",
              id: "code",
              name: "code",
              placeholder: "Code",
              regexPattern: /^\d+$/,
            },
            {
              kind: "select",
              id: "size",
              name: "size",
              isRequired: true,
              options: [{ text: "Small", value: "s" }],
            },
            { kind: "button", id: "submit", caption: "Submit" },
          ],
        }}
        onSubmit={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByPlaceholderText("Code"), {
      target: { value: "abc" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    expect(screen.getByText("Wrong format!")).toBeTruthy();
    expect(screen.getByText("Required!")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toBe("Fix the form!");
    expect(screen.getByRole("option", { name: "Pick one" })).toBeTruthy();
  });

  it("validates on blur when validateOn is blur", () => {
    render(
      <Form setup={{ ...setup, validateOn: "blur" }} onSubmit={vi.fn()} />,
    );
    const input = screen.getByPlaceholderText("Name");

    fireEvent.change(input, { target: { value: "ab" } });
    expect(screen.queryByText("Enter at least three characters.")).toBeNull();

    fireEvent.blur(input);
    expect(screen.getByText("Enter at least three characters.")).toBeTruthy();

    fireEvent.change(input, { target: { value: "abc" } });
    expect(screen.queryByText("Enter at least three characters.")).toBeNull();
  });

  it("validates only on submit, then revalidates on change", () => {
    render(
      <Form setup={{ ...setup, validateOn: "submit" }} onSubmit={vi.fn()} />,
    );
    const input = screen.getByPlaceholderText("Name");

    fireEvent.change(input, { target: { value: "ab" } });
    fireEvent.blur(input);
    expect(screen.queryByText("Enter at least three characters.")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    expect(screen.getByText("Enter at least three characters.")).toBeTruthy();

    fireEvent.change(input, { target: { value: "abc" } });
    expect(screen.queryByText("Enter at least three characters.")).toBeNull();
  });

  it("disables the submit button while an async handler runs", async () => {
    let finish: () => void = () => {};
    const onSubmit = vi.fn(
      (_data: FormValues) =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    render(
      <Form
        setup={{
          title: "Async",
          fields: [
            {
              kind: "button",
              id: "submit",
              caption: "Save",
              submittingCaption: "Saving…",
            },
          ],
        }}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    const button = screen.getByRole("button", { name: "Saving…" });
    expect(button).toHaveProperty("disabled", true);

    fireEvent.submit(button.closest("form") as HTMLFormElement);
    expect(onSubmit).toHaveBeenCalledTimes(1);

    await act(async () => finish());
    expect(screen.getByRole("button", { name: "Save" })).toHaveProperty(
      "disabled",
      false,
    );
  });

  it("supports keyboard navigation in the multi-select", () => {
    render(<Form setup={setup} onSubmit={vi.fn()} />);
    const trigger = screen.getByRole("button", { name: /interests/i });

    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    expect(document.activeElement).toBe(screen.getByLabelText("Music"));

    fireEvent.keyDown(document.activeElement as Element, { key: "Escape" });
    expect(screen.queryByLabelText("Music")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
});

describe("Form appearance", () => {
  const appearanceSetup: FormSetup = {
    title: "Styled form",
    subtitle: "Subtitle",
    fields: [
      [
        {
          kind: "text",
          type: "text",
          id: "first",
          name: "first",
          label: "First",
          isRequired: true,
        },
        { kind: "select", id: "size", name: "size", options: [] },
      ],
      {
        kind: "multi-select",
        id: "tags",
        name: "tags",
        placeholder: "Tags",
        isRequired: true,
        options: [{ text: "Blue", value: "blue" }],
      },
      {
        kind: "option",
        id: "plan",
        name: "plan",
        title: "Plan",
        isRequired: true,
        options: [{ text: "Free", value: "free" }],
      },
      {
        kind: "button",
        id: "go",
        caption: "Go",
        design: { fontWeight: 700 },
      },
    ],
  };

  it("sets only the colors and sizes passed in setup as CSS variables", () => {
    const { container, rerender } = render(
      <Form setup={appearanceSetup} onSubmit={() => {}} />,
    );
    const root = container.firstChild as HTMLElement;
    expect(root.getAttribute("style")).toBeNull();

    rerender(
      <Form
        setup={{
          ...appearanceSetup,
          colors: { primary: "#123456" },
          sizes: { fieldRadius: "12px", fieldHeight: "3rem" },
        }}
        onSubmit={() => {}}
      />,
    );
    expect(root.style.getPropertyValue("--form-primary")).toBe("#123456");
    expect(root.style.getPropertyValue("--form-field-radius")).toBe("12px");
    expect(root.style.getPropertyValue("--form-field-height")).toBe("3rem");
    expect(root.style.getPropertyValue("--form-error")).toBe("");
  });

  it("adds classNames and styles after the built-in classes", () => {
    const { container } = render(
      <Form
        setup={appearanceSetup}
        onSubmit={() => {}}
        classNames={{
          form: "card",
          title: "heading",
          fieldGroup: "row",
          field: "stack",
          label: "caption",
          input: "control",
          select: "control",
          multiSelect: "dropdown",
          options: "radios",
          option: "radio",
          button: "btn btn-primary",
          error: "invalid-feedback",
          formError: "alert",
        }}
        styles={{
          form: { maxWidth: "480px" },
          input: { borderRadius: "12px" },
          button: { fontWeight: 400, letterSpacing: "1px" },
        }}
      />,
    );
    const root = container.firstChild as HTMLElement;

    expect(root.className).toBe("fmf-form card");
    expect(root.style.maxWidth).toBe("480px");
    expect(screen.getByRole("heading").className).toBe("fmf-title heading");
    expect(container.querySelector(".fmf-field-group")?.className).toBe(
      "fmf-field-group row",
    );
    expect(screen.getByText("First").className).toBe("fmf-label caption");
    const input = screen.getByLabelText("First");
    expect(input.className).toBe("fmf-input control");
    expect(input.style.borderRadius).toBe("12px");
    expect(input.closest(".fmf-field")?.className).toBe("fmf-field stack");
    expect(container.querySelector("select")?.className).toBe(
      "fmf-select control",
    );
    expect(container.querySelector("fieldset")?.className).toBe(
      "fmf-options radios",
    );

    const button = screen.getByRole("button", { name: "Go" });
    expect(button.className).toBe("fmf-button btn btn-primary");
    // The button's own `design` wins over the form-wide `styles.button`.
    expect(button.style.fontWeight).toBe("700");
    expect(button.style.letterSpacing).toBe("1px");

    fireEvent.click(button);
    expect(screen.getByRole("alert").className).toBe(
      "fmf-error fmf-form-error invalid-feedback alert",
    );
    expect(container.querySelector(".fmf-multi-select")?.className).toBe(
      "fmf-multi-select fmf-multi-select--invalid dropdown",
    );
  });

  it("exposes field state through data attributes", async () => {
    let finish: () => void = () => {};
    const onSubmit = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const { container } = render(
      <Form setup={appearanceSetup} onSubmit={onSubmit} />,
    );
    const input = screen.getByLabelText("First");
    const field = input.closest(".fmf-field") as HTMLElement;
    const multiSelect = container.querySelector(
      ".fmf-multi-select",
    ) as HTMLElement;
    const fieldset = container.querySelector("fieldset") as HTMLElement;

    expect(field.dataset.kind).toBe("text");
    expect(field.hasAttribute("data-required")).toBe(true);
    expect(
      container
        .querySelector("select")
        ?.closest(".fmf-field")
        ?.hasAttribute("data-required"),
    ).toBe(false);
    expect(field.hasAttribute("data-invalid")).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    expect(field.getAttribute("data-invalid")).toBe("");
    expect(input.hasAttribute("data-invalid")).toBe(true);
    expect(multiSelect.hasAttribute("data-invalid")).toBe(true);
    expect(fieldset.hasAttribute("data-invalid")).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: /tags/i }));
    expect(multiSelect.hasAttribute("data-open")).toBe(true);
    const blue = screen.getByLabelText("Blue");
    expect(blue.closest("label")?.hasAttribute("data-checked")).toBe(false);
    fireEvent.click(blue);
    expect(blue.closest("label")?.hasAttribute("data-checked")).toBe(true);

    const free = screen.getByLabelText("Free");
    fireEvent.click(free);
    expect(free.closest("label")?.hasAttribute("data-checked")).toBe(true);
    fireEvent.change(input, { target: { value: "Ada" } });
    expect(field.hasAttribute("data-invalid")).toBe(false);

    const button = screen.getByRole("button", { name: "Go" });
    fireEvent.click(button);
    expect(onSubmit).toHaveBeenCalled();
    const root = container.firstChild as HTMLElement;
    expect(root.hasAttribute("data-submitting")).toBe(true);
    expect(button.hasAttribute("data-submitting")).toBe(true);

    await act(async () => {
      finish();
    });
    expect(root.hasAttribute("data-submitting")).toBe(false);
  });
});
