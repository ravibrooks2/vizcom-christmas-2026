export function createFinaleState({ prizes, contestantNumbers, saved } = {}) {
  const prizeList = (Array.isArray(prizes) ? prizes : []).map((prize) => ({ ...prize }));
  const prizeIds = new Set(prizeList.map((prize) => prize.id));
  const roster = new Set((contestantNumbers || []).map(String));
  let selections = {};
  let decisions = {};
  let locked = false;
  let originalWinners = {};
  let replacements = {};
  let grandWinner = null;

  const success = (message = "") => ({ ok: true, message });
  const failure = (message) => ({ ok: false, message });
  const record = (value) => value && typeof value === "object" && !Array.isArray(value);
  const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

  function number(value) {
    const input = String(value ?? "").trim();
    if (!/^\d{1,2}$/.test(input)) return null;
    const padded = input.padStart(2, "0");
    return roster.has(padded) ? padded : null;
  }

  function normalizeWinners(winners) {
    const result = {};
    if (!record(winners)) return result;
    Object.keys(winners).forEach((id) => {
      const contestant = number(winners[id]);
      if (contestant && id !== "__proto__" && id !== "constructor" && id !== "prototype") {
        result[id] = contestant;
      }
    });
    return result;
  }

  function sameWinners(first, second) {
    const keys = Object.keys(first);
    return keys.length === Object.keys(second).length && keys.every((id) => first[id] === second[id]);
  }

  function currentWinners(winners) {
    return locked || winners === undefined ? originalWinners : normalizeWinners(winners);
  }

  function reconcile(winners) {
    const assigned = normalizeWinners(winners);
    if (locked) {
      return sameWinners(originalWinners, assigned)
        ? success()
        : failure("The original winners changed after choices were locked. Restore the recorded winners or reset the draw.");
    }
    Object.keys(selections).forEach((id) => {
      if (!prizeIds.has(id) || assigned[id] !== selections[id]) delete selections[id];
    });
    Object.keys(decisions).forEach((id) => {
      if (!prizeIds.has(id) || assigned[id] !== decisions[id].number) delete decisions[id];
    });
    originalWinners = { ...assigned };
    Object.keys(replacements).forEach((id) => {
      if (!['enter', 'forfeit'].includes(decisions[id]?.choice) ||
          prizeList.some((prize) => assigned[prize.id] === replacements[id])) delete replacements[id];
    });
    return success();
  }

  function getEntries(winners) {
    const assigned = currentWinners(winners);
    const seen = new Set();
    return prizeList.flatMap((prize) => {
      const contestant = selections[prize.id];
      if (!contestant || contestant !== assigned[prize.id] || decisions[prize.id]?.choice !== 'enter' ||
          decisions[prize.id]?.number !== contestant || seen.has(contestant)) return [];
      seen.add(contestant);
      return [{ prizeId: prize.id, number: contestant }];
    });
  }

  function returnedPrizes(winners) {
    const assigned = currentWinners(winners);
    return prizeList.filter((prize) => decisions[prize.id]?.number === assigned[prize.id] &&
      ['enter', 'forfeit'].includes(decisions[prize.id]?.choice))
      .map((prize) => ({ ...prize }));
  }

  function toggle(prizeId, winners) {
    return confirmDecision(prizeId, 'enter', winners);
  }

  function confirmDecision(prizeId, choice, winners) {
    if (locked) return failure("Decisions are final. Reset the draw to start again.");
    if (decisions[prizeId]) return failure("This decision is final and cannot be changed.");
    reconcile(winners);
    if (!prizeIds.has(prizeId)) return failure("This prize is not part of the grand-prize offer.");
    const assigned = number(winners?.[prizeId]);
    if (!assigned) return failure("Enter this prize's original winner before confirming their decision.");
    if (decisions[prizeId]?.number === assigned) return failure("This decision is final and cannot be changed.");
    if (!['keep', 'enter', 'forfeit'].includes(choice)) return failure("Choose TAKE IT or RISK IT before confirming.");
    if (choice === 'enter') selections[prizeId] = assigned;
    else delete selections[prizeId];
    decisions[prizeId] = { number: assigned, choice };
    return success(choice === 'enter' ? "RISK IT: Grand Prize entry confirmed. Redraw this prize now."
      : choice === 'forfeit' ? "TIME'S UP: Prize forfeited. Redraw this prize now."
        : "TAKE IT: Prize won. This decision is final.");
  }

  function validateOriginals(winners) {
    const assigned = normalizeWinners(winners);
    if (prizeList.some((prize) => !assigned[prize.id])) {
      return failure("Enter all seven eligible original winners before locking choices.");
    }
    const eligibleNumbers = prizeList.map((prize) => assigned[prize.id]);
    if (new Set(eligibleNumbers).size !== eligibleNumbers.length) {
      return failure("Each of the seven eligible prizes needs a different original winner. Correct duplicate winners before locking.");
    }
    return success();
  }

  function lock(winners) {
    if (locked) return reconcile(winners);
    reconcile(winners);
    const valid = validateOriginals(winners);
    if (!valid.ok) return valid;
    if (prizeList.some(({ id }) => decisions[id]?.number !== number(winners?.[id]))) {
      return failure("Resolve all seven decisions before confirming the Grand Prize contenders.");
    }
    if (returnedPrizes(winners).some(({ id }) => !replacements[id])) {
      return failure("Finish every immediate redraw before confirming the Grand Prize contenders.");
    }
    originalWinners = normalizeWinners(winners);
    locked = true;
    return success(getEntries(winners).length
      ? "Grand Prize contenders confirmed. All decisions are final."
      : "All decisions are final. Nobody entered the Grand Prize draw.");
  }

  function unlock() {
    return failure("Decisions are final and cannot be unlocked. Reset the draw to start again.");
  }

  function validateReplacement(prizeId, value, winners) {
    const contestant = number(value);
    if (!contestant) return failure("Enter a valid contestant number.");
    if (winners !== undefined) {
      const consistent = reconcile(winners);
      if (!consistent.ok) return consistent;
    }
    if (!prizeIds.has(prizeId) || !['enter', 'forfeit'].includes(decisions[prizeId]?.choice)) {
      return failure("This prize was not risked or forfeited and cannot be redrawn.");
    }
    if (prizeList.some((prize) => originalWinners[prize.id] === contestant)) {
      return failure("This person already won an original prize. Draw another number for the returned prize.");
    }
    if (Object.entries(replacements).some(([id, assigned]) => id !== prizeId && assigned === contestant)) {
      return failure("This person already won a returned prize. Draw another number.");
    }
    if (replacements[prizeId] && replacements[prizeId] !== contestant) {
      return failure("This replacement winner keeps the prize. The award is final.");
    }
    if (grandWinner && replacements[prizeId] !== contestant) {
      return failure("Clear the grand-prize winner before changing a returned-prize winner.");
    }
    return success();
  }

  function setReplacement(prizeId, value, winners) {
    const valid = validateReplacement(prizeId, value, winners);
    if (!valid.ok) return valid;
    replacements[prizeId] = number(value);
    return success();
  }

  function clearReplacement(prizeId) {
    if (replacements[prizeId]) return failure("This replacement winner keeps the prize. The award is final.");
    if (grandWinner) return failure("Clear the grand-prize winner before changing a returned-prize winner.");
    if (!prizeIds.has(prizeId) || !['enter', 'forfeit'].includes(decisions[prizeId]?.choice)) {
      return failure("This prize is not in the returned-prize draw.");
    }
    delete replacements[prizeId];
    return success();
  }

  function validateGrand(value, winners) {
    if (!locked) return failure("Lock choices before drawing the grand-prize winner.");
    if (winners !== undefined) {
      const consistent = reconcile(winners);
      if (!consistent.ok) return consistent;
    }
    const entries = getEntries(winners);
    if (!entries.length) return failure("Nobody surrendered a prize, so there is no grand-prize draw.");
    if (returnedPrizes(winners).some((prize) => !replacements[prize.id])) {
      return failure("Announce a winner for every returned prize before the grand-prize draw.");
    }
    const contestant = number(value);
    if (!contestant) return failure("Enter a valid contestant number.");
    if (!entries.some((entry) => entry.number === contestant)) {
      return failure("This person is not in the locked grand-prize draw. Enter one of the displayed entrants.");
    }
    return success();
  }

  function setGrand(value, winners) {
    const valid = validateGrand(value, winners);
    if (!valid.ok) return valid;
    grandWinner = number(value);
    return success();
  }

  function clearGrand() {
    grandWinner = null;
    return success();
  }

  function reset() {
    selections = {};
    decisions = {};
    locked = false;
    originalWinners = {};
    replacements = {};
    grandWinner = null;
    return success();
  }

  function getSnapshot() {
    return {
      version: 1,
      selections: { ...selections },
      decisions: Object.fromEntries(Object.entries(decisions).map(([id, decision]) => [id, { ...decision }])),
      locked,
      originalWinners: { ...originalWinners },
      replacements: { ...replacements },
      grandWinner,
    };
  }

  function restore(value) {
    if (!record(value) || value.version !== 1 || !record(value.selections)) return;
    Object.keys(value.selections).forEach((id) => {
      const contestant = number(value.selections[id]);
      if (prizeIds.has(id) && contestant) selections[id] = contestant;
    });
    if (record(value.decisions)) Object.keys(value.decisions).forEach((id) => {
      const decision = value.decisions[id];
      const contestant = number(decision?.number);
      if (!prizeIds.has(id) || !contestant || !['keep', 'enter', 'forfeit'].includes(decision.choice)) return;
      if ((decision.choice === 'enter' && selections[id] === contestant) ||
          (['keep', 'forfeit'].includes(decision.choice) && !own(selections, id))) {
        decisions[id] = { number: contestant, choice: decision.choice };
      }
    });
    const originals = normalizeWinners(value.originalWinners);
    if (value.locked === true && (!validateOriginals(originals).ok ||
        Object.keys(selections).some((id) => originals[id] !== selections[id]))) {
      reset();
      return;
    }
    originalWinners = { ...originals };
    if (value.locked !== true) Object.entries(decisions).forEach(([id, decision]) => {
      if (!originalWinners[id]) originalWinners[id] = decision.number;
    });
    // Legacy locked draws already made their choices before individual rounds existed.
    if (value.locked === true) prizeList.forEach(({ id }) => {
      if (decisions[id]?.number !== originals[id]) {
        decisions[id] = { number: originals[id], choice: selections[id] ? 'enter' : 'keep' };
      }
    });
    locked = value.locked === true;
    if (record(value.replacements)) {
      prizeList.forEach((prize) => {
        if (own(value.replacements, prize.id)) setReplacement(prize.id, value.replacements[prize.id]);
      });
    }
    if (locked && value.grandWinner) setGrand(value.grandWinner);
  }

  restore(saved);
  return {
    toggle, confirmDecision, reconcile, getEntries, returnedPrizes, lock, unlock,
    isLocked: () => locked,
    validateReplacement, setReplacement, clearReplacement,
    validateGrand, setGrand, clearGrand, reset, getSnapshot,
  };
}
