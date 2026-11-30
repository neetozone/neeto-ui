import React, { forwardRef } from "react";

import { Field, getIn } from "formik";
import PropTypes from "prop-types";
import { dissoc } from "ramda";

import CheckboxField from "components/Checkbox";

const Checkbox = forwardRef(({ name, ...rest }, ref) => (
  <Field {...{ name }}>
    {({ field, meta, form }) => {
      const { status = {}, setStatus } = form;
      const fieldStatus = getIn(status, name);

      const fieldProps = {
        ...field,
        // Formik stores a boolean only when the input's DOM value is empty,
        // "true" or "false". React 18 turned value={undefined} into "", React 19
        // leaves the browser default "on", which makes Formik store ["on"] for a
        // field that starts undefined. A value passed in rest still wins.
        value: field.value ?? "",
        onChange: e => {
          setStatus(dissoc(name, status));
          field.onChange(e);
        },
      };

      return (
        <CheckboxField
          checked={!!field.value}
          {...{ ...fieldProps, ref }}
          error={meta.touched ? meta.error || fieldStatus : ""}
          {...rest}
        />
      );
    }}
  </Field>
));

Checkbox.displayName = "Checkbox";

Checkbox.propTypes = {
  /**
   * The name of the Checkbox.
   */
  name: PropTypes.string,
};

export default Checkbox;
