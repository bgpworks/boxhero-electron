import { isMac, isWindows } from "../../envs";
import Container from "./Container";
import MenuButton from "./MenuButton";
import NavigationControls from "./NavigationControls";
import RestoreButton from "./RestoreButton";
import WindowControls from "./WindowControls";

function TitleBar() {
  return (
    <Container>
      {isWindows && <MenuButton />}
      <NavigationControls />
      {isWindows && <WindowControls />}
      {isMac && <RestoreButton />}
    </Container>
  );
}

export default TitleBar;
