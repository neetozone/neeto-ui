import React from "react";

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BrowserRouter, MemoryRouter } from "react-router-dom";
import { CompatRouter } from "react-router-dom-v5-compat";

import { Tab } from "components";

const renderAt = (path, children) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <CompatRouter>
        <Tab>{children}</Tab>
      </CompatRouter>
    </MemoryRouter>
  );

const getTab = name => screen.getByRole("tab", { name });

describe("Tab", () => {
  it("should render without error", () => {
    render(
      <Tab>
        <Tab.Item>Tab 1</Tab.Item>
        <Tab.Item>Tab 2</Tab.Item>
      </Tab>
    );
    expect(screen.getByText("Tab 1")).toBeInTheDocument();
    expect(screen.getByText("Tab 2")).toBeInTheDocument();
  });

  it("should render a link when activeClassName is provided", () => {
    render(
      <BrowserRouter>
        <CompatRouter>
          <Tab>
            <Tab.Item activeClassName="active" to="/route">
              Tab 1
            </Tab.Item>
            <Tab.Item>Tab 2</Tab.Item>
          </Tab>
        </CompatRouter>
      </BrowserRouter>
    );
    const linkTab = screen.getByRole("tab", { name: "Tab 1" });
    expect(linkTab).toBeInTheDocument();
    expect(linkTab).toHaveAttribute("href", "/route");
  });

  it("should render icon when provided", () => {
    render(
      <Tab>
        <Tab.Item icon={() => <svg data-testid="svg-icon" />}>Tab 1</Tab.Item>
      </Tab>
    );
    expect(screen.getByTestId("svg-icon")).toBeInTheDocument();
  });

  it("should render icon when icon className is provided", () => {
    render(
      <Tab>
        <Tab.Item icon="icon">Tab 1</Tab.Item>
      </Tab>
    );
    expect(screen.getByTestId("tab-item-icon")).toBeInTheDocument();
  });

  it("should call onClick when clicked on Tab", async () => {
    const onClick = jest.fn();
    render(
      <Tab>
        <Tab.Item {...{ onClick }} icon="icon">
          Tab 1
        </Tab.Item>
      </Tab>
    );
    await userEvent.click(screen.getByText("Tab 1"));
    expect(onClick).toHaveBeenCalled();
  });

  it("should make the tab active when active prop is true", () => {
    render(
      <Tab>
        <Tab.Item active>Tab 1</Tab.Item>
        <Tab.Item>Tab 2</Tab.Item>
      </Tab>
    );
    expect(screen.getByText("Tab 1")).toHaveClass("active");
  });

  it("should mark a link tab active on its route and nested routes", () => {
    render(
      <MemoryRouter initialEntries={["/route/nested"]}>
        <CompatRouter>
          <Tab>
            <Tab.Item activeClassName="active" to="/route">
              Tab 1
            </Tab.Item>
            <Tab.Item exact activeClassName="active" to="/route">
              Tab 2
            </Tab.Item>
            <Tab.Item activeClassName="active" to="/other">
              Tab 3
            </Tab.Item>
          </Tab>
        </CompatRouter>
      </MemoryRouter>
    );
    expect(screen.getByRole("tab", { name: "Tab 1" })).toHaveClass("active");
    expect(screen.getByRole("tab", { name: "Tab 2" })).not.toHaveClass(
      "active"
    );

    expect(screen.getByRole("tab", { name: "Tab 3" })).not.toHaveClass(
      "active"
    );
  });

  it("should mark a tab linking to the root active on nested pages", () => {
    renderAt(
      "/route/nested",
      <>
        <Tab.Item activeClassName="active" to="/">
          Home
        </Tab.Item>
        <Tab.Item exact activeClassName="active" to="/">
          Exact home
        </Tab.Item>
      </>
    );
    expect(getTab("Home")).toHaveClass("active");
    expect(getTab("Home")).toHaveAttribute("aria-current", "page");
    expect(getTab("Exact home")).not.toHaveClass("active");
    expect(getTab("Exact home")).not.toHaveAttribute("aria-current");
  });

  it("should mark an exact tab active on its route with a trailing slash", () => {
    renderAt(
      "/route/",
      <Tab.Item exact activeClassName="active" to="/route">
        Tab 1
      </Tab.Item>
    );
    expect(getTab("Tab 1")).toHaveClass("active");
  });

  it("should match case sensitively only when sensitive is set", () => {
    renderAt(
      "/route",
      <>
        <Tab.Item activeClassName="active" to="/Route">
          Insensitive
        </Tab.Item>
        <Tab.Item sensitive activeClassName="active" to="/Route">
          Sensitive
        </Tab.Item>
      </>
    );
    expect(getTab("Insensitive")).toHaveClass("active");
    expect(getTab("Sensitive")).not.toHaveClass("active");
    expect(getTab("Sensitive")).not.toHaveAttribute("sensitive");
  });

  it("should apply activeStyle only when the tab is active", () => {
    renderAt(
      "/route",
      <>
        <Tab.Item
          activeClassName="active"
          activeStyle={{ color: "red" }}
          style={{ margin: "1px" }}
          to="/route"
        >
          Active
        </Tab.Item>
        <Tab.Item
          activeClassName="active"
          activeStyle={{ color: "red" }}
          style={{ margin: "1px" }}
          to="/other"
        >
          Inactive
        </Tab.Item>
      </>
    );
    expect(getTab("Active")).toHaveStyle({ color: "red", margin: "1px" });
    expect(getTab("Inactive")).toHaveStyle({ margin: "1px" });
    expect(getTab("Inactive")).not.toHaveStyle({ color: "red" });
  });

  it("should fill innerRef with the link element", () => {
    const innerRef = React.createRef();
    renderAt(
      "/",
      <Tab.Item {...{ innerRef }} activeClassName="active" to="/route">
        Tab 1
      </Tab.Item>
    );
    expect(innerRef.current).toBe(getTab("Tab 1"));
  });

  it("should resolve a relative link against the current URL", () => {
    renderAt(
      "/users/123",
      <Tab.Item activeClassName="active" to="edit">
        Edit
      </Tab.Item>
    );
    expect(getTab("Edit")).toHaveAttribute("href", "/users/edit");
  });
});
