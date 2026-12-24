import { css } from "styled-components";

export const canInteract = css`
  -webkit-app-region: no-drag;
  z-index: 9999;
`;

export const flexCenter = css`
  display: flex;
  justify-content: center;
  align-items: center;
`;

export const verticalCenter = css`
  position: absolute;
  top: 50%;
  transform: translate(0, -50%);
`;
