import { styled } from "styled-components";

import { canInteract, verticalCenter } from "../../styles/cssSnippets";

const ButtonGroup = styled.nav`
  height: 100%;

  display: inline-flex;
  gap: 12px;
  align-items: center;

  ${verticalCenter}
  ${canInteract}
`;

export default ButtonGroup;
