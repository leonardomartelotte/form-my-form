import { cleanup, fireEvent, render, screen } from "@testing-library/vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSSRApp, h, nextTick } from "vue";
import { renderToString } from "vue/server-renderer";
import Form from "./Form";
import type { FormSetup, FormValues } from "../types";

const setup: FormSetup = {
  title: "Test form",
  messages: { general: "Please complete the form." },
  colors: { primary: "#123456" },
  fields: [
    {
      kind: "text",
      type: "text",
      id: "name",
      name: "name",
      label: "Name",
      placeholder: "Jane Doe",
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
      errorMessage: "Choose a country.",
      options: [{ text: "Canada", value: "ca" }],
    },
    {
      kind: "multi-select",
      id: "interests",
      name: "interests",
      placeholder: "Interests",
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
    {
      kind: "button",
      id: "submit",
      caption: "Submit",
      submittingCaption: "Submitting…",
    },
  ],
};

afterEach(cleanup);

describe("Vue Form", () => {
  it("applies colors and submits a plain copy of the typed values", async () => {
    const onSubmit = vi.fn();
    const { container } = render(Form, { props: { setup, onSubmit } });

    expect(
      (container.firstChild as HTMLElement).style.getPropertyValue(
        "--form-primary",
      ),
    ).toBe("#123456");

    await fireEvent.update(screen.getByLabelText("Name"), "Morgan");
    await fireEvent.update(screen.getByRole("combobox"), "ca");
    await fireEvent.click(screen.getByRole("button", { name: /interests/i }));
    await fireEvent.click(screen.getByLabelText("Music"));
    await fireEvent.click(screen.getByLabelText("Pickup"));
    await fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    expect(onSubmit).toHaveBeenCalledWith({
      name: "Morgan",
      country: "ca",
      interests: ["music"],
      delivery: "pickup",
    });
  });

  it("shows an error for every invalid field and does not submit", async () => {
    const onSubmit = vi.fn();
    render(Form, { props: { setup, onSubmit } });

    await fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    expect(screen.getByRole("alert").textContent).toBe(
      "Please complete the form.",
    );
    expect(screen.getByText("Enter at least three characters.")).toBeTruthy();
    expect(screen.getByText("Choose a country.")).toBeTruthy();
    expect(screen.getByText("Choose an interest.")).toBeTruthy();
    expect(screen.getByText("Choose a delivery option.")).toBeTruthy();
    expect(screen.getByLabelText("Name").getAttribute("aria-invalid")).toBe(
      "true",
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("prefills from initialValues and keeps typing on equal updates", async () => {
    const { rerender } = render(Form, {
      props: { setup, initialValues: { name: "Morgan", country: "ca" } },
    });
    const input = screen.getByLabelText("Name");

    expect(input).toHaveProperty("value", "Morgan");
    expect(screen.getByRole("combobox")).toHaveProperty("value", "ca");

    await fireEvent.update(input, "Draft");
    await rerender({ initialValues: { name: "Morgan", country: "ca" } });
    expect(input).toHaveProperty("value", "Draft");

    await rerender({ initialValues: { name: "Alex" } });
    expect(screen.getByLabelText("Name")).toHaveProperty("value", "Alex");
  });

  it("validates on blur when validateOn is blur", async () => {
    render(Form, { props: { setup: { ...setup, validateOn: "blur" } } });
    const input = screen.getByLabelText("Name");

    await fireEvent.update(input, "ab");
    expect(screen.queryByText("Enter at least three characters.")).toBeNull();

    await fireEvent.blur(input);
    expect(screen.getByText("Enter at least three characters.")).toBeTruthy();
  });

  it("disables the submit button while an async handler runs", async () => {
    let finish: () => void = () => {};
    const onSubmit = vi.fn(
      (_data: FormValues) =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    render(Form, {
      props: {
        setup: {
          title: "Async",
          fields: [{ kind: "button", id: "save", caption: "Save" }],
        },
        onSubmit,
      },
    });

    await fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByRole("button", { name: "Save" })).toHaveProperty(
      "disabled",
      true,
    );

    finish();
    await Promise.resolve();
    await nextTick();
    expect(screen.getByRole("button", { name: "Save" })).toHaveProperty(
      "disabled",
      false,
    );
  });

  it("supports keyboard navigation in the multi-select", async () => {
    render(Form, { props: { setup } });
    const trigger = screen.getByRole("button", { name: /interests/i });

    await fireEvent.keyDown(trigger, { key: "ArrowDown" });
    await nextTick();
    expect(document.activeElement).toBe(screen.getByLabelText("Music"));

    await fireEvent.keyDown(document.activeElement as Element, {
      key: "Escape",
    });
    expect(screen.queryByLabelText("Music")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("renders on the server", async () => {
    const html = await renderToString(
      createSSRApp({ render: () => h(Form, { setup }) }),
    );

    expect(html).toContain('class="fmf-form"');
    expect(html).toContain('<label class="fmf-label" for="name"');
    expect(html).toContain("Test form");
  });

  it("renders on the server without empty style attributes", async () => {
    const html = await renderToString(
      createSSRApp({
        render: () => h(Form, { setup: { ...setup, colors: {} } }),
      }),
    );

    expect(html).not.toContain('style=""');
    expect(html).toContain('data-kind="text"');
  });
});

describe("Vue Form appearance", () => {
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

  it("sets only the colors and sizes passed in setup as CSS variables", async () => {
    const { container, rerender } = render(Form, {
      props: { setup: appearanceSetup },
    });
    const root = container.firstChild as HTMLElement;
    expect(root.getAttribute("style")).toBeNull();

    await rerender({
      setup: {
        ...appearanceSetup,
        colors: { primary: "#123456" },
        sizes: { fieldRadius: "12px", fieldHeight: "3rem" },
      },
    });
    expect(root.style.getPropertyValue("--form-primary")).toBe("#123456");
    expect(root.style.getPropertyValue("--form-field-radius")).toBe("12px");
    expect(root.style.getPropertyValue("--form-field-height")).toBe("3rem");
    expect(root.style.getPropertyValue("--form-error")).toBe("");
  });

  it("adds classNames and styles after the built-in classes", async () => {
    const { container } = render(Form, {
      props: {
        setup: appearanceSetup,
        classNames: {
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
        },
        styles: {
          form: { maxWidth: "480px" },
          input: { borderRadius: "12px" },
          button: { fontWeight: 400, letterSpacing: "1px" },
        },
      },
    });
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

    await fireEvent.click(button);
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
    const { container } = render(Form, {
      props: { setup: appearanceSetup, onSubmit },
    });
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

    await fireEvent.click(screen.getByRole("button", { name: "Go" }));
    expect(field.getAttribute("data-invalid")).toBe("");
    expect(input.hasAttribute("data-invalid")).toBe(true);
    expect(multiSelect.hasAttribute("data-invalid")).toBe(true);
    expect(fieldset.hasAttribute("data-invalid")).toBe(true);

    await fireEvent.click(screen.getByRole("button", { name: /tags/i }));
    expect(multiSelect.hasAttribute("data-open")).toBe(true);
    const blue = screen.getByLabelText("Blue");
    expect(blue.closest("label")?.hasAttribute("data-checked")).toBe(false);
    await fireEvent.click(blue);
    expect(
      screen
        .getByLabelText("Blue")
        .closest("label")
        ?.hasAttribute("data-checked"),
    ).toBe(true);

    await fireEvent.click(screen.getByLabelText("Free"));
    expect(
      screen
        .getByLabelText("Free")
        .closest("label")
        ?.hasAttribute("data-checked"),
    ).toBe(true);
    await fireEvent.update(input, "Ada");
    expect(field.hasAttribute("data-invalid")).toBe(false);

    const button = screen.getByRole("button", { name: "Go" });
    await fireEvent.click(button);
    expect(onSubmit).toHaveBeenCalled();
    const root = container.firstChild as HTMLElement;
    expect(root.hasAttribute("data-submitting")).toBe(true);
    expect(button.hasAttribute("data-submitting")).toBe(true);

    finish();
    await Promise.resolve();
    await nextTick();
    expect(root.hasAttribute("data-submitting")).toBe(false);
  });
});
