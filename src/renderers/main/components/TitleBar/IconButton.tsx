import { styled } from "styled-components";

import { COLORS } from "../../constants";
import { flexCenter } from "../../styles/cssSnippets";

const Button = styled.button`
  border: none;
  padding: 0;

  ${flexCenter}

  width: 24px;
  height: 24px;
  border-radius: 4px;
  background-color: transparent;

  outline: none;
  transition: background-color 0.2s ease-in-out;

  &:enabled {
    cursor: pointer;

    &:hover {
      background-color: rgba(255, 255, 255, 0.1);
    }
  }
`;

interface IconButtonProps {
  icon: React.FC<React.SVGProps<SVGSVGElement>>;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
}

function IconButton({ icon: Icon, disabled, ...props }: IconButtonProps) {
  return (
    <Button
      disabled={disabled}
      {...props}>
      <Icon
        color={COLORS.TITLEBAR_BTN}
        opacity={disabled ? 0.4 : 1}
        width="16px"
        height="16px"
      />
    </Button>
  );
}

export default IconButton;
