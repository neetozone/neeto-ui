import React from "react";

import classnames from "classnames";
import PropTypes from "prop-types";
import { NavLink } from "react-router-dom-v5-compat";

import { getLinkProps } from "utils";

const Item = ({
  active,
  className = "",
  children,
  icon = null,
  onClick = () => {},
  activeClassName = "",
  exact,
  to,
  ...otherProps
}) => {
  const Icon =
    typeof icon === "string"
      ? () => <i className={icon} data-testid="tab-item-icon" />
      : icon || React.Fragment;

  const Parent = activeClassName ? NavLink : "button";
  // The v6 NavLink adds the "active" class itself when it matches, as the v5
  // one did by default, and its `end` replaces `exact`.
  const elementSpecificProps = activeClassName
    ? { ...getLinkProps(to), end: exact ?? otherProps.end }
    : { type: "button" };

  return (
    <Parent
      aria-selected={active}
      data-testid="tab-item"
      role="tab"
      className={classnames(
        [
          "neeto-ui-tab neeto-ui-flex neeto-ui-items-center neeto-ui-justify-center neeto-ui-select-none",
          className,
        ],
        { active }
      )}
      {...{ onClick, ...otherProps, ...elementSpecificProps }}
    >
      {icon && <Icon className="neeto-ui-tab__icon" />}
      {children}
    </Parent>
  );
};

Item.displayName = "Tab.Item";

Item.propTypes = {
  /**
   * To set the active Tab
   */
  active: PropTypes.bool,
  /**
   * Extra classes can be provided to the TabItem
   */
  className: PropTypes.string,
  /**
   * To add content inside TabItem
   */
  children: PropTypes.node,
  /**
   * To add icons to TabItem
   */
  icon: PropTypes.oneOfType([PropTypes.string, PropTypes.elementType]),
  /**
   * Callback to be triggered when user clicks on the TabItem
   */
  onClick: PropTypes.func,
  activeClassName: PropTypes.string,
  /**
   * To match the route exactly when the TabItem is a link
   */
  exact: PropTypes.bool,
};

export default Item;
