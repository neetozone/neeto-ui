import { useEffect, useState } from "react";

import { isPresent } from "neetocist";
import { isNil, mergeLeft } from "ramda";
import { useNavigate } from "react-router-dom-v5-compat";

import { useQueryParams } from "hooks";
import { buildUrl, getQueryParams, setToLocalStorage } from "utils";

import { TABLE_SORT_ORDERS, URL_SORT_ORDERS } from "../constants";
import {
  getSortInfoFromQueryParams,
  getSortField,
  getPersistedTableSort,
  getSortPreferenceLocalStorageKey,
} from "../utils";

const useTableSort = ({
  shouldPersistSort = false,
  localStorageKeyPrefix,
} = {}) => {
  const queryParams = useQueryParams();
  const [sortedInfo, setSortedInfo] = useState(() =>
    getSortInfoFromQueryParams(queryParams)
  );

  useEffect(() => {
    setSortedInfo(getSortInfoFromQueryParams(queryParams));
  }, [queryParams?.sort_by, queryParams?.order_by]);

  const navigate = useNavigate();

  const persistSortPreference = params => {
    if (!shouldPersistSort) return;

    setToLocalStorage(getSortPreferenceLocalStorageKey(localStorageKeyPrefix), {
      sort_by: params.sort_by ?? null,
      order_by: params.order_by ?? null,
    });
  };

  useEffect(() => {
    if (!shouldPersistSort) return;

    const currentQueryParams = getQueryParams();
    if (isPresent(currentQueryParams.sort_by)) return;

    const persistedSort = getPersistedTableSort(localStorageKeyPrefix);
    if (
      isNil(persistedSort?.sort_by) ||
      isNil(TABLE_SORT_ORDERS[persistedSort?.order_by])
    ) {
      return;
    }

    // Restore the persisted sort into the URL on mount; the URL remains the
    // single source of truth afterwards.
    navigate(
      buildUrl(
        window.location.pathname,
        mergeLeft(
          { sort_by: persistedSort.sort_by, order_by: persistedSort.order_by },
          currentQueryParams
        )
      ),
      { replace: true }
    );
    // navigate changes on every navigation, unlike the v5 history, so it is
    // left out to run this only when the persistence settings change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shouldPersistSort, localStorageKeyPrefix]);

  const handleTableChange = (pagination, sorter) => {
    const params = {
      sort_by: sorter.order ? getSortField(sorter.field) : undefined,
      order_by: URL_SORT_ORDERS[sorter.order],
      page: pagination.current,
    };

    persistSortPreference(params);

    const pathname = window.location.pathname;
    navigate(buildUrl(pathname, mergeLeft(params, queryParams)));
  };

  return { handleTableChange, sortedInfo, setSortedInfo };
};

export default useTableSort;
