"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Dices, EyeOff, Users, NotebookPen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGm } from "@/components/gm-provider";
import { appendSessionLog, getActiveCampaign, updateMember } from "@/lib/gm-store";
import {
  DEGREE_LABEL,
  ROLL_KIND_LABEL,
  rollD20,
  rollParty,
  summarizeRolls,
  type RollKind,
  type RollOutcome,
} from "@/lib/hidden-rolls";

const DEGREE_STYLE: Record<string, string> = {
  criticalSuccess: "text-primary font-semibold",
  success: "text-primary",
  failure: "text-muted-foreground",
  criticalFailure: "text-destructive",
};

/** Скрытые броски: мастер кидает за партию, игроки результата не видят. */
export function GmRolls() {
  const { state, update, ready } = useGm();
  const router = useRouter();
  const campaign = getActiveCampaign(state);

  const [dcInput, setDcInput] = useState("");
  const [kind, setKind] = useState<RollKind>("perception");
  const [customMod, setCustomMod] = useState("0");
  const [outcomes, setOutcomes] = useState<RollOutcome[] | null>(null);
  const [rolledKind, setRolledKind] = useState<RollKind>("perception");
  const [rolledDc, setRolledDc] = useState<number | null>(null);

  if (!ready) {
    return (
      <div className="container mx-auto px-4 py-8 text-sm text-muted-foreground">
        Загружаю группу…
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="mx-auto max-w-2xl rounded-xl border border-dashed p-8 text-center">
          <Users className="mx-auto mb-3 h-8 w-8 text-muted-foreground/60" />
          <h1 className="text-lg font-semibold">Нет активной кампании</h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Броски идут за состав активной кампании. Создайте кампанию или
            выберите активную.
          </p>
          <Button className="mt-4" onClick={() => router.push("/gm/campaigns")}>
            К кампаниям
          </Button>
        </div>
      </div>
    );
  }

  const dc = dcInput.trim() === "" ? null : parseInt(dcInput, 10);
  const validDc = dc !== null && Number.isFinite(dc) ? dc : null;

  const modifierFor = (memberId: string, current: RollKind): number => {
    const member = campaign.members.find((m) => m.id === memberId);
    if (!member) return 0;
    if (current === "perception") return member.perception;
    if (current === "stealth") return member.stealth;
    const parsed = parseInt(customMod, 10);
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const roll = (current: RollKind) => {
    if (campaign.members.length === 0) {
      toast.error("В группе никого нет");
      return;
    }
    const targets = campaign.members.map((m, i) => ({
      id: m.id,
      name: m.characterName.trim() || m.playerName.trim() || `Игрок ${i + 1}`,
      modifier: modifierFor(m.id, current),
    }));
    setOutcomes(rollParty(targets, rollD20, validDc));
    setRolledKind(current);
    setRolledDc(validDc);
    setKind(current);
  };

  const writeToJournal = () => {
    if (!outcomes) return;
    update((prev) =>
      appendSessionLog(
        prev,
        campaign.id,
        summarizeRolls(rolledKind, outcomes, rolledDc)
      )
    );
    toast.success("Записано в журнал сессии");
  };

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="space-y-1">
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <EyeOff className="h-6 w-6 text-primary" />
            Скрытые броски
          </h1>
          <p className="text-sm text-muted-foreground">
            Восприятие и Скрытность за игроков по правилам бросает мастер втайне.
            Кампания «{campaign.name}» · {campaign.members.length} игрок(ов).
          </p>
        </header>

        <section className="space-y-4 rounded-xl border bg-card p-5">
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="roll-dc">Сложность (необязательно)</Label>
              <Input
                id="roll-dc"
                className="h-9 w-36"
                type="number"
                value={dcInput}
                placeholder="КС"
                onChange={(e) => setDcInput(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="custom-mod">Модификатор для своего броска</Label>
              <Input
                id="custom-mod"
                className="h-9 w-36"
                type="number"
                value={customMod}
                onChange={(e) => setCustomMod(e.target.value)}
              />
            </div>

            <div className="ml-auto flex flex-wrap gap-2">
              <Button onClick={() => roll("perception")}>
                <Dices className="mr-1.5 h-4 w-4" />
                Восприятие
              </Button>
              <Button variant="outline" onClick={() => roll("stealth")}>
                <Dices className="mr-1.5 h-4 w-4" />
                Скрытность
              </Button>
              <Button variant="outline" onClick={() => roll("custom")}>
                <Dices className="mr-1.5 h-4 w-4" />
                Свой
              </Button>
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Сложность можно не указывать — тогда программа покажет только
            результаты, а степень успеха вы определите сами.
          </p>
        </section>

        <section className="rounded-xl border bg-card p-5">
          <h2 className="mb-3 font-semibold">Модификаторы группы</h2>
          {campaign.members.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              В кампании нет игроков — добавьте их в разделе «Группы».
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="pb-2 font-medium">Персонаж</th>
                    <th className="w-32 pb-2 font-medium">Восприятие</th>
                    <th className="w-32 pb-2 font-medium">Скрытность</th>
                  </tr>
                </thead>
                <tbody>
                  {campaign.members.map((member, index) => (
                    <tr key={member.id} className="border-t border-border/50">
                      <td className="py-1.5">
                        {member.characterName.trim() ||
                          member.playerName.trim() ||
                          `Игрок ${index + 1}`}
                      </td>
                      <td className="py-1.5 pr-2">
                        <Input
                          className="h-9"
                          type="number"
                          value={member.perception}
                          aria-label={`Восприятие: ${member.characterName || member.playerName}`}
                          onChange={(e) =>
                            update((prev) =>
                              updateMember(prev, campaign.id, member.id, {
                                perception: Number(e.target.value) || 0,
                              })
                            )
                          }
                        />
                      </td>
                      <td className="py-1.5">
                        <Input
                          className="h-9"
                          type="number"
                          value={member.stealth}
                          aria-label={`Скрытность: ${member.characterName || member.playerName}`}
                          onChange={(e) =>
                            update((prev) =>
                              updateMember(prev, campaign.id, member.id, {
                                stealth: Number(e.target.value) || 0,
                              })
                            )
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {outcomes && (
          <section className="rounded-xl border bg-card p-5">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <h2 className="font-semibold">
                Результат · {ROLL_KIND_LABEL[kind]}
                {rolledDc !== null ? ` против КС ${rolledDc}` : ""}
              </h2>
              <Button
                size="sm"
                variant="outline"
                className="ml-auto"
                onClick={writeToJournal}
              >
                <NotebookPen className="mr-1.5 h-3.5 w-3.5" />
                В журнал сессии
              </Button>
            </div>

            <ul className="space-y-1.5">
              {outcomes.map((outcome) => (
                <li
                  key={outcome.id}
                  className="flex flex-wrap items-center gap-2 rounded-lg bg-muted/40 px-3 py-2"
                >
                  <span className="flex-1 font-medium">{outcome.name}</span>
                  <span className="text-sm text-muted-foreground">
                    d20: {outcome.die}
                    {outcome.modifier >= 0
                      ? ` + ${outcome.modifier}`
                      : ` − ${Math.abs(outcome.modifier)}`}
                  </span>
                  <span className="w-12 text-right text-lg font-semibold">
                    {outcome.total}
                  </span>
                  {outcome.degree && (
                    <span
                      className={`w-28 text-right text-sm ${DEGREE_STYLE[outcome.degree]}`}
                    >
                      {DEGREE_LABEL[outcome.degree]}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
