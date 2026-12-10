import React from "react";

import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BrowserRouter, MemoryRouter } from "react-router-dom";
import { CompatRouter, useLocation } from "react-router-dom-v5-compat";

import { Button } from "components";

describe("Button", () => {
  it("should render without error", () => {
    const { getByText } = render(<Button label="Button" />);
    expect(getByText("Button")).toBeInTheDocument();
  });

  it("should call onClick on button click", async () => {
    const onClick = jest.fn();
    const { getByText } = render(<Button {...{ onClick }} label="Button" />);
    await userEvent.click(getByText("Button"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("should not call onClick on button click when disabled", async () => {
    const onClick = jest.fn();
    const { getByText } = render(
      <Button {...{ onClick }} disabled label="Button" />
    );
    await userEvent.click(getByText("Button"));
    expect(onClick).toHaveBeenCalledTimes(0);
  });

  it("should not call onClick on button click when loading", async () => {
    const onClick = jest.fn();
    const { getByText } = render(
      <Button {...{ onClick }} loading label="Button" />
    );
    await userEvent.click(getByText("Button"));
    expect(onClick).toHaveBeenCalledTimes(0);
  });

  it("should show tooltip when button is hovered", async () => {
    const { getByText } = render(
      <Button label="Button" tooltipProps={{ content: "Tooltip" }} />
    );
    await userEvent.hover(getByText("Button"));
    expect(getByText("Tooltip")).toBeInTheDocument();
  });

  it("should show icon when icon string is provided", () => {
    const { getByTestId } = render(<Button icon="check" />);
    expect(getByTestId("class-icon")).toBeInTheDocument();
  });

  it("should show icon when icon component is provided", () => {
    const { getByTestId } = render(
      <Button icon={() => <svg data-testid="svg-icon" />} />
    );
    expect(getByTestId("svg-icon")).toBeInTheDocument();
  });

  it("should render a link when `href` prop is given", () => {
    const { getByRole } = render(
      <Button href="https://example.com" label="Link" />
    );
    expect(getByRole("link")).toHaveAttribute("href", "https://example.com");
  });

  it("should render a router link when `to` prop is given", () => {
    const { getByRole } = render(
      <BrowserRouter>
        <CompatRouter>
          <Button label="Router Link" to="/some-path" />
        </CompatRouter>
      </BrowserRouter>
    );
    expect(getByRole("link")).toHaveAttribute("href", "/some-path");
  });

  it("should pass the state in a `to` object to the next location", async () => {
    let location;
    const LocationSpy = () => {
      location = useLocation();

      return null;
    };

    const { getByRole } = render(
      <MemoryRouter>
        <CompatRouter>
          <Button
            label="Router Link"
            to={{ pathname: "/next", search: "?a=1", state: { from: "home" } }}
          />
          <LocationSpy />
        </CompatRouter>
      </MemoryRouter>
    );
    expect(getByRole("link")).toHaveAttribute("href", "/next?a=1");
    await userEvent.click(getByRole("link"));
    expect(location).toMatchObject({
      pathname: "/next",
      search: "?a=1",
      state: { from: "home" },
    });
  });

  it("should resolve a relative `to` against the current URL", () => {
    const { getAllByRole } = render(
      <MemoryRouter initialEntries={["/users/123"]}>
        <CompatRouter>
          <Button label="String" to="edit" />
          <Button
            label="Object"
            to={{ pathname: "../teams", search: "?a=1" }}
          />
          <Button label="Absolute" to="/settings" />
        </CompatRouter>
      </MemoryRouter>
    );
    const [stringLink, objectLink, absoluteLink] = getAllByRole("link");
    expect(stringLink).toHaveAttribute("href", "/users/edit");
    expect(objectLink).toHaveAttribute("href", "/teams?a=1");
    expect(absoluteLink).toHaveAttribute("href", "/settings");
  });
});
