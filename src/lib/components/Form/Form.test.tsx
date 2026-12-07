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
