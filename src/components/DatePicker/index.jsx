import React, {
  forwardRef,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";

import { DatePicker as AntDatePicker } from "antd";
import classnames from "classnames";
import { isNotPresent } from "neetocist";
import { Left, Right, Calendar, Close } from "neetoicons";
import PropTypes from "prop-types";
import { equals } from "ramda";

import { Tag } from "components";
import Label from "components/Label";
import { useSyncedRef, useId } from "hooks";
import {
  noop,
  hyphenize,
  dayjs,
  getTimezoneAppliedDateTime,
  getValidDayjsValue,
} from "utils";

import IconOverride from "./IconOverride";
import Provider from "./Provider";
import Today from "./Today";
import { getAllowed, formattedString } from "./utils";
import TimezoneSelect from "./TimezoneSelect";

const INPUT_SIZES = { small: "small", medium: "medium", large: "large" };

const { RangePicker } = AntDatePicker;

const datePickerTypes = { range: RangePicker, date: AntDatePicker };

const DatePicker = forwardRef(
  (
    {
      className = "",
      label = "",
      size = INPUT_SIZES.medium,
      dropdownClassName = "",
      popupClassName = "",
      dateFormat = "DD/MM/YYYY",
      timeFormat = "HH:mm:ss",
      placeholder,
      disabled,
      onChange = noop,
      onOk = noop,
      picker = "date",
      showTime = false,
      needConfirm,
      type = "date",
      nakedInput = false,
      error = "",
      defaultValue,
      value: inputValue,
      labelProps,
      required = false,
      allowClear = true,
      maxDate,
      minDate,
      timePickerProps,
      timezone,
      onTimezoneChange,
      onOpenChange,
      onKeyDown,
      ...otherProps
    },
    ref
  ) => {
    const [value, setValue] = useState(inputValue);
    const [mode, setMode] = useState(picker);
    const [pickerValue, setPickerValue] = useState(undefined);
    const id = useId(otherProps.id);
    const datePickerRef = useSyncedRef(ref);
    const isDatePickerOpen = useRef(otherProps.open ?? false);

    const Component = datePickerTypes[type?.toLowerCase()];
    const format = showTime ? `${dateFormat} ${timeFormat}` : dateFormat;
    const isOkButtonVisible = showTime || needConfirm;

    const errorId = `error_${id}`;

    useEffect(() => {
      setValue(inputValue);
    }, [inputValue]);

    useEffect(() => {
      setMode(picker);
    }, [picker]);

    const getAllowedValue = useCallback(
      date => getAllowed(date, minDate, maxDate),
      [minDate, maxDate]
    );

    const handleOnChange = (date, dateString) => {
      if (type === "range" && isNotPresent(date)) {
        return onChange([], dateString);
      }

      const allowed = getAllowedValue(getTimezoneAppliedDateTime(date));
      setValue(allowed);

      return onChange(allowed, formattedString(allowed, dateFormat));
    };

    const handleOnCalendarChange = date => {
      if (type === "range" || !isOkButtonVisible || !date) return;

      const allowed = getAllowedValue(getTimezoneAppliedDateTime(date));
      setValue(allowed);
    };

    const handleOnOpenChange = open => {
      if (!open && isOkButtonVisible && !equals(value, inputValue)) {
        onChange(value, formattedString(value, dateFormat));
      }

      isDatePickerOpen.current = open;
      onOpenChange?.(open);
    };

    const handleOnKeyDown = e => {
      if (!isDatePickerOpen.current) return;

      e.stopPropagation();
      onKeyDown?.(e);
    };

    const renderExtraFooter = () => (
      <div className="flex items-center justify-between px-3">
        {type !== "range" && mode !== "date" ? (
          <Today
            onClick={() => {
              const today = dayjs();
              setValue(today);
              onChange(today, formattedString(today, dateFormat));
              setMode(picker);
            }}
          />
        ) : (
          <div />
        )}
        {onTimezoneChange ? (
          <TimezoneSelect value={timezone} onChange={onTimezoneChange} />
        ) : (
          <div />
        )}
      </div>
    );

    return (
      <Provider>
        <div className="neeto-ui-input__wrapper">
          {label && <Label {...{ required, ...labelProps }}>{label}</Label>}
          <Component
            data-testid={label ? `${hyphenize(label)}-input` : "picker-input"}
            defaultValue={getValidDayjsValue(defaultValue)}
            placeholder={placeholder ?? format}
            ref={datePickerRef}
            showTime={showTime && { format: timeFormat, ...timePickerProps }}
            value={getValidDayjsValue(value)}
            className={classnames("neeto-ui-date-input", [className], {
              "neeto-ui-date-input--small": size === "small",
              "neeto-ui-date-input--medium": size === "medium",
              "neeto-ui-date-input--large": size === "large",
              "neeto-ui-date-input--disabled": disabled,
              "neeto-ui-date-input--naked": nakedInput,
              "neeto-ui-date-input--error": !!error,
            })}
            popupClassName={classnames("neeto-ui-date-time-dropdown", [
              dropdownClassName, // Will be removed in the next major version
              popupClassName,
            ])}
            onCalendarChange={handleOnCalendarChange}
            onChange={handleOnChange}
            onKeyDown={handleOnKeyDown}
            onOpenChange={handleOnOpenChange}
            {...{
              disabled,
              format,
              maxDate,
              minDate,
              needConfirm,
              onOk,
              picker,
              renderExtraFooter,
              ...otherProps,
              ...(type === "date" && {
                mode,
                pickerValue,
                onPanelChange: (pickerValue, mode) => {
                  setPickerValue(pickerValue);
                  setMode(mode);
                },
              }),
            }}
            getNow={dayjs}
            nextIcon={<IconOverride icon={Right} />}
            prevIcon={<IconOverride icon={Left} />}
            superNextIcon={<IconOverride icon={Right} />}
            superPrevIcon={<IconOverride icon={Left} />}
            allowClear={
              allowClear && {
                clearIcon: (
                  <Close data-testid="date-time-clear-icon" size={16} />
                ),
              }
            }
            suffixIcon={
              timezone ? (
                <Tag className="uppercase" label={timezone} />
              ) : (
                <Calendar size={16} />
              )
            }
          />
          {!!error && typeof error === "string" && (
            <p
              className="neeto-ui-input__error"
              data-testid={`${hyphenize(label)}-input-error`}
              id={errorId}
            >
              {error}
            </p>
          )}
        </div>
      </Provider>
    );
  }
);

DatePicker.displayName = "DatePicker";

DatePicker.propTypes = {
  /**
   * To provide external classnames to DatePicker component.
   */
  className: PropTypes.string,
  /**
   * To provide external classnames to DatePicker popup.
   */
  popupClassName: PropTypes.string,
  /**
   * To set the text to be displayed above the DatePicker.
   */
  label: PropTypes.string,
  /**
   * To specify the label props to be passed to the Label component.
   */
  labelProps: PropTypes.object,
  /**
   * To set the size of the DatePicker.
   */
  size: PropTypes.oneOf(Object.values(INPUT_SIZES)),
  /**
   * To set the DatePicker as naked Input field.
   */
  nakedInput: PropTypes.bool,
  /**
   * To specify the error message to be shown in the DatePicker.
   */
  error: PropTypes.oneOfType([PropTypes.string, PropTypes.bool]),
  /**
   * To set DatePicker as disabled.
   */
  disabled: PropTypes.bool,
  /**
   * To specify custom classnames to be applied to the DatePicker dropdown.
   */
  dropdownClassName: PropTypes.string,
  /**
   * To specify the date format.
   */
  dateFormat: PropTypes.string,
  /**
   * To specify the time format.
   */
  timeFormat: PropTypes.string,
  /**
   * To specify the placeholder text for the DatePicker, if not provided, the format will be used as placeholder.
   */
  placeholder: PropTypes.string,
  /**
   * To specify props to be passed to the time picker.
   */
  timePickerProps: PropTypes.object,
  /**
   * To specify the timezone.
   */
  timezone: PropTypes.string,
  /**
   * For `DateInput`,(date, dateString) => {} <br />
   * For `DateRange`, (date, [startDate, endDate]) => {}
   */
  onChange: PropTypes.func,
  /**
   * Callback function which will be invoked when ok button is clicked in DateInput
   */
  onOk: PropTypes.func,
  /**
   * To specify the type of the picker.
   */
  picker: PropTypes.oneOf(["date", "week", "month", "quarter", "year"]),
  /**
   * To show time picker
   */
  showTime: PropTypes.bool,
  /**
   * When true, the picker shows an OK button.
   */
  needConfirm: PropTypes.bool,
  /**
   * To specify the type of the DatePicker.
   */
  type: PropTypes.oneOf(Object.keys(datePickerTypes)),
  /**
   * To specify the values to be displayed inside the DatePicker.
   */
  value: PropTypes.oneOfType([PropTypes.array, PropTypes.object]),
  /**
   * To specify the default values to be displayed inside the DatePicker.
   */
  defaultValue: PropTypes.oneOfType([PropTypes.array, PropTypes.object]),
  /**
   * To specify whether the Date picker is required or not.
   */
  required: PropTypes.bool,
  /**
   * To specify whether the Date picker value can be cleared or not.
   */
  allowClear: PropTypes.bool,
  /**
   * To specify the minimum date of the DatePicker.
   */
  minDate: PropTypes.object,
  /**
   * To specify the maximum date of the DatePicker.
   */
  maxDate: PropTypes.object,
  /**
   * Callback function which will be invoked when the DatePicker is opened or closed.
   */
  onOpenChange: PropTypes.func,
  /**
   * Callback function which will be invoked when a key is pressed.
   */
  onKeyDown: PropTypes.func,
};

export default DatePicker;
