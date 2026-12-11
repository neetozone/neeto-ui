import React, { useSyncExternalStore } from "react";

import { Route, Router, Routes } from "react-router";

// The router that products get from neeto-commons' AppContainer.
// BlockNavigation needs its history object, because the history in React
// Router's own BrowserRouter and MemoryRouter has no `block`.
const HistoryRouter = ({ children, history }) => {
  const location = useSyncExternalStore(history.listen, () => history.location);

  return (
    <Router
      {...{ location }}
      navigationType={history.action}
      navigator={history}
    >
      <Routes>
        <Route element={children} path="*" />
      </Routes>
    </Router>
  );
};

export default HistoryRouter;
