import { Component, type ReactNode } from "react";

/** se o aparelho não abrir o 3D, fica a foto que já estava no lugar e a página segue funcionando */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default SceneBoundary;
