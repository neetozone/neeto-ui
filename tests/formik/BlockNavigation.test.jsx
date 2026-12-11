/* eslint-disable @bigbinary/neeto/use-common-routes */
import React, { useMemo } from "react";

import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryHistory } from "history";
import { repeat } from "ramda";
import { Link, Route, Routes } from "react-router";
import * as yup from "yup";

import BlockNavigation from "formikcomponents/BlockNavigation";
import Form from "formikcomponents/Form";
import Input from "formikcomponents/Input";

import HistoryRouter from "../helpers/HistoryRouter";

const firstName = "Oliver",
  lastName = "Smith";
const TestComponent = () => <div>Home page</div>;
const mockSubmit = jest.fn();
const TestForm = ({ isDirty, saveAndContinue }) => (
  <>
    <Link to="/home">Home</Link>
    <Form
      formikProps={{
        initialValues: { firstName, lastName },
        validationSchema: yup.object().shape({
          firstName: yup.string().required("First name is required"),
          lastName: yup.string().required("Last name is required"),
        }),
        onSubmit: mockSubmit,
      }}
    >
      <BlockNavigation {...{ isDirty, saveAndContinue }} />
      <Input
        label="First name"
        name="firstName"
        placeholder="First name"
        type="text"
      />
      <Input
        label="Last name"
        name="lastName"
        placeholder="Last name"
        type="text"
      />
    </Form>
  </>
);

const TestBlockNavigation = ({ isDirty, saveAndContinue }) => {
  const history = useMemo(() => createMemoryHistory(), []);

  return (
    <HistoryRouter {...{ history }}>
      <Routes>
        <Route
          element={<TestForm {...{ isDirty, saveAndContinue }} />}
          path="/"
        />
        <Route element={<TestComponent />} path="/home" />
      </Routes>
    </HistoryRouter>
  );
};

describe("formik/BlockNavigation", () => {
  let consoleSpy;

  beforeEach(() => {
    consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleSpy.mockRestore();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should render without errors", () => {
    render(<TestBlockNavigation />);

    expect(screen.getByPlaceholderText("First name")).toBeInTheDocument();
    expect(screen.queryByText(/Home page/i)).not.toBeInTheDocument();
  });

  it("should allow navigation when form is empty", async () => {
    render(<TestBlockNavigation />);

    await userEvent.click(screen.getByRole("link"));
    expect(screen.getByText(/Home page/i)).toBeInTheDocument();
  });

  it("should not allow navigation when form isn't empty", async () => {
    render(<TestBlockNavigation />);

    const firstNameInput = screen.getByPlaceholderText("First name");
    await userEvent.type(firstNameInput, "Sam");
    await userEvent.click(screen.getByRole("link"));

    expect(screen.queryByText(/Home page/i)).not.toBeInTheDocument();
  });

  it("should not allow navigation if isDirty prop is true", async () => {
    render(<TestBlockNavigation isDirty />);

    await userEvent.click(screen.getByRole("link"));
    expect(screen.queryByText(/Home page/i)).not.toBeInTheDocument();
  });

  it("should display an Alert modal with Continue and Cancel buttons", async () => {
    render(<TestBlockNavigation isDirty />);

    await userEvent.click(screen.getByRole("link"));
    expect(screen.getByText(/You have unsaved changes/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Discard and leave this page" })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Save and continue" })
    ).toBeInTheDocument();
  });

  it("should display the `Stay on this page` button when saveAndContinue is disabled", async () => {
    render(<TestBlockNavigation isDirty saveAndContinue={false} />);

    await userEvent.click(screen.getByRole("link"));
    expect(
      screen.getByRole("button", { name: "Stay on this page" })
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("button", { name: "Save and continue" })
    ).not.toBeInTheDocument();
  });

  it("should close the modal and return to previous state on clicking the close button", async () => {
    render(<TestBlockNavigation isDirty />);

    const firstNameInput = screen.getByPlaceholderText("First name");

    await userEvent.click(screen.getByRole("link"));

    const alertCloseButton = screen.getByTestId("modal-close-button");
    await userEvent.click(alertCloseButton);

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    );
    expect(firstNameInput).toBeInTheDocument();
  });

  it("should allow navigation and reset the form if the Discard and leave this page button is clicked", async () => {
    render(<TestBlockNavigation isDirty />);

    const firstNameInput = screen.getByPlaceholderText("First name");
    await userEvent.type(
      firstNameInput,
      repeat("{backspace}", firstName.length).join("")
    );
    await userEvent.type(firstNameInput, "Sam");

    expect(firstNameInput.value).toBe("Sam");

    await userEvent.click(screen.getByRole("link"));

    const continueButton = screen.getByRole("button", {
      name: "Discard and leave this page",
    });
    await userEvent.click(continueButton);

    await waitFor(() => expect(continueButton).not.toBeInTheDocument());
    expect(screen.getByText(/Home page/i)).toBeInTheDocument();
    expect(mockSubmit).not.toHaveBeenCalled();
  });

  it("should stay on the page and retain the changes in the form if the `Stay on this page` button is clicked", async () => {
    render(<TestBlockNavigation isDirty saveAndContinue={false} />);

    const firstNameInput = screen.getByPlaceholderText("First name");
    await userEvent.type(
      firstNameInput,
      repeat("{backspace}", firstName.length).join("")
    );
    await userEvent.type(firstNameInput, "Sam");

    expect(firstNameInput.value).toBe("Sam");

    await userEvent.click(screen.getByRole("link"));

    const submitButton = screen.getByRole("button", {
      name: "Stay on this page",
    });
    await userEvent.click(submitButton);

    await waitFor(() => expect(submitButton).not.toBeInTheDocument());
    expect(screen.queryByText(/Home page/i)).not.toBeInTheDocument();
    expect(mockSubmit).not.toHaveBeenCalled();
  });

  describe("with saveAndContinue", () => {
    it("should display the `Save and continue` button instead of `Stay on this page`", async () => {
      render(<TestBlockNavigation isDirty saveAndContinue />);

      await userEvent.click(screen.getByRole("link"));

      expect(
        screen.getByRole("button", { name: "Save and continue" })
      ).toBeInTheDocument();

      expect(
        screen.queryByRole("button", { name: "Stay on this page" })
      ).not.toBeInTheDocument();
    });

    it("should submit the form and continue the blocked navigation once the save resolves", async () => {
      mockSubmit.mockResolvedValueOnce();
      render(<TestBlockNavigation saveAndContinue />);

      const firstNameInput = screen.getByPlaceholderText("First name");
      await userEvent.type(firstNameInput, "Sam");
      await userEvent.click(screen.getByRole("link"));

      await userEvent.click(
        screen.getByRole("button", { name: "Save and continue" })
      );

      await waitFor(() =>
        expect(screen.getByText(/Home page/i)).toBeInTheDocument()
      );
      expect(mockSubmit).toHaveBeenCalledTimes(1);
    });

    it("should show a loading state on the primary button while the save is pending", async () => {
      let resolveSubmit;
      mockSubmit.mockImplementationOnce(
        () => new Promise(resolve => (resolveSubmit = resolve))
      );
      render(<TestBlockNavigation saveAndContinue />);

      const firstNameInput = screen.getByPlaceholderText("First name");
      await userEvent.type(firstNameInput, "Sam");
      await userEvent.click(screen.getByRole("link"));

      const submitButton = screen.getByRole("button", {
        name: "Save and continue",
      });
      await userEvent.click(submitButton);

      expect(submitButton).toHaveClass("neeto-ui-btn--loading");
      expect(
        screen.getByRole("button", { name: "Discard and leave this page" })
      ).toBeDisabled();

      resolveSubmit();
      await waitFor(() =>
        expect(screen.getByText(/Home page/i)).toBeInTheDocument()
      );
    });

    it("should stay on the page with the block still active when the save fails", async () => {
      mockSubmit.mockRejectedValueOnce(new Error("save failed"));
      render(<TestBlockNavigation saveAndContinue />);

      const firstNameInput = screen.getByPlaceholderText("First name");
      await userEvent.type(firstNameInput, "Sam");
      await userEvent.click(screen.getByRole("link"));

      await userEvent.click(
        screen.getByRole("button", { name: "Save and continue" })
      );

      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
      );
      expect(screen.queryByText(/Home page/i)).not.toBeInTheDocument();
      expect(mockSubmit).toHaveBeenCalledTimes(1);

      // The form is still dirty, so navigating again must be blocked.
      expect(firstNameInput.value).toBe(`${firstName}Sam`);
      await userEvent.click(screen.getByRole("link"));
      expect(
        screen.getByRole("button", { name: "Save and continue" })
      ).toBeInTheDocument();
      expect(screen.queryByText(/Home page/i)).not.toBeInTheDocument();
    });

    it("should stay on the page without submitting when the form has validation errors", async () => {
      render(<TestBlockNavigation saveAndContinue />);

      const firstNameInput = screen.getByPlaceholderText("First name");
      await userEvent.clear(firstNameInput);
      await userEvent.click(screen.getByRole("link"));

      await userEvent.click(
        screen.getByRole("button", { name: "Save and continue" })
      );

      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
      );
      expect(screen.queryByText(/Home page/i)).not.toBeInTheDocument();
      expect(screen.getByText(/First name is required/i)).toBeInTheDocument();
      expect(mockSubmit).not.toHaveBeenCalled();
    });
  });
});
