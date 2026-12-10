import React from "react";

import classnames from "classnames";
import { NavLink, useLocation } from "react-router-dom-v5-compat";

import NavIconWrapper from "./NavIconWrapper";

const LINK_CLASS_NAME =
  "neeto-ui-flex neeto-ui-items-center neeto-ui-no-underline neeto-ui-select-none neeto-ui-sidebar__link";

const Links = ({ navLinks = [], tooltipStyle }) => {
  const location = useLocation();

  return (
    <div className="neeto-ui-sidebar__links">
      {navLinks.map(
        (
          {
            label,
            to,
            icon,
            description,
            className = LINK_CLASS_NAME,
            ...otherProps
          },
          mainIndex
        ) => {
          const IconSVG = icon;
          // A prefix match, which is looser than the v6 NavLink's own one.
          const url = new URL(to, window.location.href);
          const isActive = location.pathname.startsWith(url.pathname);

          return (
            <NavIconWrapper
              {...{ description, label, tooltipStyle }}
              icon={<IconSVG color="#68737D" />}
              key={mainIndex}
            >
              <NavLink
                {...{ to, ...otherProps }}
                className={classnames(className, { active: isActive })}
              >
                {icon && (
                  <div
                    className="neeto-ui-flex neeto-ui-items-center neeto-ui-justify-center neeto-ui-sidebar__link-icon"
                    data-testid={label}
                  >
                    <IconSVG />
                  </div>
                )}
              </NavLink>
            </NavIconWrapper>
          );
        }
      )}
    </div>
  );
};

export default Links;
