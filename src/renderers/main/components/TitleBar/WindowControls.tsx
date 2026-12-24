import { styled } from "styled-components";

import useWindowStat from "../../hooks/useWindowStat";
import Close from "../../images/close.svg?react";
import Maximize from "../../images/maximize.svg?react";
import Minimize from "../../images/minimize.svg?react";
import Restore from "../../images/restore.svg?react";
import ButtonGroup from "./ButtonGroup";
import IconButton from "./IconButton";

const PositionedButtonGroup = styled(ButtonGroup)`
  right: 20px;
`;

function WindowControls() {
  const { isFullScreen, isMaximized } = useWindowStat();
  const { toggleMaximize, minimize, close } = window.electronAPI.window;

  return (
    <PositionedButtonGroup>
      <IconButton
        icon={Minimize}
        onClick={minimize}
      />
      <IconButton
        icon={isMaximized || isFullScreen ? Restore : Maximize}
        onClick={toggleMaximize}
      />
      <IconButton
        icon={Close}
        onClick={close}
      />
    </PositionedButtonGroup>
  );
}

export default WindowControls;
