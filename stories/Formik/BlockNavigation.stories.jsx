import React from "react";

import { BrowserRouter as Router } from "react-router-dom";
import { CompatRouter, Route, Routes } from "react-router-dom-v5-compat";
import * as yup from "yup";

import { Button as NeetoUIButton } from "components";
import { Input, BlockNavigation } from "formikcomponents";
import Button from "formikcomponents/Button";
import Form from "formikcomponents/Form";

const description = `
\`import { BlockNavigation } from "@bigbinary/neetoui/formik";\`

The neetoUI \`BlockNavigation\` component is used to prevent navigation when there
are unsaved changes. It is designed to enhance the user experience by alerting
users to the presence of pending modifications and giving them the option to
save or discard those changes before navigating away from the current page or
route.

By default (\`saveAndContinue\`), the primary button is "Save and continue",
which submits the surrounding Formik form and resumes the blocked navigation
once the save settles. Return the save request's promise from \`onSubmit\` so
the navigation waits for (and a failure cancels) the save. Pass
\`saveAndContinue={false}\` to restore the "Stay on this page" button, which
keeps the user on the page without submitting.
`;

const metadata = {
  title: "Formik/BlockNavigation",
  component: BlockNavigation,
  parameters: {
    layout: "fullscreen",
    docs: { description: { component: description } },
  },
};

const FormikStory = args => (
  <Router>
    <CompatRouter>
      <Routes>
        <Route
          path="*"
          element={
            <div className="sp space-x-5 space-y-5 p-10">
              <NeetoUIButton
                iconPosition="left"
                label="Go back"
                style="secondary"
                to="/test"
                type="button"
              />
              <Form
                formikProps={{
                  initialValues: { firstName: "Oliver", lastName: "" },
                  validationSchema: yup.object({
                    firstName: yup.string().required("First name is required"),
                    lastName: yup.string().required("Last name is required"),
                  }),
                  onSubmit: () => {
                    window.alert("Form submitted without errors");

                    return Promise.resolve();
                  },
                }}
                {...args}
              >
                <BlockNavigation saveAndContinue={args.saveAndContinue} />
                <div className="space-y-4">
                  <Input required label="First name" name="firstName" />
                  <Input required label="Last name" name="lastName" />
                  <div className="flex justify-center">
                    <Button label="Submit" type="submit" />
                  </div>
                </div>
              </Form>
            </div>
          }
        />
        {/* eslint-disable-next-line @bigbinary/neeto/use-common-routes */}
        <Route element={<div>Test</div>} path="/test" />
      </Routes>
    </CompatRouter>
  </Router>
);

FormikStory.storyName = "BlockNavigation";
FormikStory.args = { saveAndContinue: true };

export { FormikStory };

export default metadata;
