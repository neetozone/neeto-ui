import { useContext, useEffect, useRef, useState } from "react";

import { UNSAFE_NavigationContext } from "react-router-dom-v5-compat";

const useNavPrompt = ({ shouldBlock = true }) => {
  const [isBlocked, setIsBlocked] = useState(false);

  // Blocking needs the v5 history, as v6 has no history.block outside a data
  // router. Under CompatRouter, the v6 navigator is that v5 history.
  const { navigator: history } = useContext(UNSAFE_NavigationContext);
  const unblockRef = useRef();
  const navRef = useRef();

  const continueNavigation = () => {
    if (!(isBlocked && unblockRef.current)) return;
    unblockRef.current?.();
    setIsBlocked(false);
    if (navRef.current) {
      const { action, transition } = navRef.current;
      handleNavigation(action, transition);
    }
  };

  const hidePrompt = () => setIsBlocked(false);

  const handleNavigation = (action, transition) => {
    switch (action) {
      case "PUSH":
        history.push(transition);
        break;
      case "REPLACE":
        history.replace(transition);
        break;
      case "POP":
        history.goBack();
        break;
    }
  };

  useEffect(() => {
    if (shouldBlock) {
      unblockRef.current = history.block((transition, action) => {
        setIsBlocked(true);
        navRef.current = { transition, action };

        return false;
      });

      return () => {
        if (unblockRef.current) {
          unblockRef.current();
        }
      };
    }

    return undefined;
  }, [shouldBlock]);

  return { isBlocked, continueNavigation, hidePrompt };
};

export default useNavPrompt;
