import React from "react";

import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import showWaveEffect from "antd/lib/_util/wave/WaveEffect";
import { BrowserRouter } from "react-router-dom";
import { CompatRouter } from "react-router-dom-v5-compat";

import { DatePicker, Table, TimePicker } from "components";
import { dayjs } from "utils";

jest.mock("antd/lib/_util/wave/WaveEffect", () => ({
  __esModule: true,
  default: jest.fn(),
}));

const defaultValue = dayjs(new Date(1999, 7, 16));

// antd starts the wave in the animation frame after the click.
const clickAndWaitForWave = async element => {
  await userEvent.click(element);
  await act(() => new Promise(resolve => setTimeout(resolve, 50)));
};

describe("antd wave effect", () => {
  beforeEach(() => {
    showWaveEffect.mockClear();
    // antd skips the wave for elements without a size, which is all of them in jsdom.
    jest
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockReturnValue(new DOMRect(0, 0, 10, 10));
  });

  afterEach(() => jest.restoreAllMocks());

  it("should not run on clicking the OK button of DatePicker", async () => {
    const onOk = jest.fn();
    render(<DatePicker {...{ defaultValue, onOk }} open showTime />);
    await clickAndWaitForWave(screen.getByText("OK"));
    expect(onOk).toHaveBeenCalledTimes(1);
    expect(showWaveEffect).not.toHaveBeenCalled();
  });

  it("should not run on clicking the OK button of TimePicker", async () => {
    render(<TimePicker {...{ defaultValue }} open />);
    await clickAndWaitForWave(screen.getByText("OK"));
    expect(showWaveEffect).not.toHaveBeenCalled();
  });

  it("should not run on selecting a Table row", async () => {
    const onRowSelect = jest.fn();
    render(
      <BrowserRouter>
        <CompatRouter>
          <Table
            {...{ onRowSelect }}
            rowSelection
            rowData={[{ id: 1 }]}
            columnData={[
              { dataIndex: "id", key: "id", title: "ID", width: 150 },
            ]}
          />
        </CompatRouter>
      </BrowserRouter>
    );
    await clickAndWaitForWave(screen.getAllByRole("checkbox")[1]);
    expect(onRowSelect).toHaveBeenCalledTimes(1);
    expect(showWaveEffect).not.toHaveBeenCalled();
  });
});
