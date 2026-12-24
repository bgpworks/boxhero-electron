import { styled } from "styled-components";

import useNavStat from "../../hooks/useNavStat";
import Back from "../../images/back.svg?react";
import Forward from "../../images/forward.svg?react";
import Reload from "../../images/reload.svg?react";
import ButtonGroup from "./ButtonGroup";
import IconButton from "./IconButton";

const PositionedButtonGroup = styled(ButtonGroup)`
  left: calc(55px + 9%);
`;

function NavigationControls() {
  const { canGoBack, canGoForward } = useNavStat();
  const { goBack, goForward, reload } = window.electronAPI.navigation;

  return (
    <PositionedButtonGroup>
      <IconButton
        icon={Back}
        onClick={goBack}
        disabled={!canGoBack}
      />
      <IconButton
        icon={Forward}
        onClick={goForward}
        disabled={!canGoForward}
      />
      <IconButton
        icon={Reload}
        onClick={reload}
      />
    </PositionedButtonGroup>
  );
}

export default NavigationControls;
