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
});
