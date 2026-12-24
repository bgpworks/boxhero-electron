import { styled } from "styled-components";

import Menu from "../../images/menu.svg?react";
import { canInteract, verticalCenter } from "../../styles/cssSnippets";
import IconButton from "./IconButton";

const LeftButton = styled(IconButton)`
  left: 20px;

  ${verticalCenter}
  ${canInteract}
`;

function MenuButton() {
  const { openMainMenu } = window.electronAPI.app;

  return (
    <LeftButton
      icon={Menu}
      onClick={openMainMenu}
    />
  );
}

export default MenuButton;
