"use client";

import { useState } from "react";

const APPROVED = 250;

export function AllowanceDemo() {
  const [left, setLeft] = useState(APPROVED);
  const [note, setNote] = useState({ text: "Try to take more than you were given.", refused: false });

  const take = (amount: number) => {
    // Same words as ERC20InsufficientAllowance in lib/errors.ts.
    if (amount > left) return setNote({ text: "Allowance is too low for this transfer.", refused: true });
    setLeft(left - amount);
    setNote({ text: `You took ${amount}. ${left - amount} left to spend.`, refused: false });
  };
  const approve = () => {
    setLeft(APPROVED);
    setNote({ text: `Approved ${APPROVED} ASDT.`, refused: false });
  };

  return (
    <article className="tile approve w5">
      <h3>Let someone else spend some</h3>
      <p className="what">You approve a friend’s wallet for {APPROVED} ASDT. Now be the friend.</p>
      <div className="meter">
        <span className="num">{left} <small>ASDT still allowed</small></span>
        <div className="bar"><i style={{ transform: `scaleX(${left / APPROVED})` }} /></div>
        <p className={note.refused ? "say-so no" : "say-so"} role="status">{note.text}</p>
        <div className="take">
          <button className="small" type="button" onClick={() => take(100)}>Take 100</button>
          <button className="small" type="button" onClick={() => take(300)}>Take 300</button>
          <button className="small" type="button" onClick={approve}>Approve {APPROVED} again</button>
        </div>
      </div>
    </article>
  );
}
