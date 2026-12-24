import { styled } from "styled-components";

import useWindowStat from "../../hooks/useWindowStat";
import Restore from "../../images/restore.svg?react";
import { canInteract, verticalCenter } from "../../styles/cssSnippets";
import IconButton from "./IconButton";

const RightButton = styled(IconButton)`
  right: 20px;

  ${verticalCenter}
  ${canInteract}
`;

function RestoreButton() {
  const { isFullScreen } = useWindowStat();
  const { toggleMaximize } = window.electronAPI.window;

  if (!isFullScreen) return null;

  return (
    <RightButton
      icon={Restore}
      onClick={toggleMaximize}
    />
  );
}

export default RestoreButton;
