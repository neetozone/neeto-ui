import { mergeLeft } from "ramda";
import { useNavigate } from "react-router-dom-v5-compat";

import { useQueryParams } from "hooks";
import { buildUrl } from "utils";

const usePaginationQueryParams = () => {
  const queryParams = useQueryParams();
  const navigate = useNavigate();

  const updatePageInQueryParam = page => {
    const params = { page };

    const pathname = window.location.pathname;
    navigate(buildUrl(pathname, mergeLeft(params, queryParams)));
  };

  return { updatePageInQueryParam };
};

export default usePaginationQueryParams;
