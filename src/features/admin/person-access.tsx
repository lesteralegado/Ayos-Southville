import { useEffect, useId, useRef, useState } from "react";
import { operatingCopy, type OperatingCopyKey } from "@/features/i18n/operating-copy";
import { allowedRoles, type PilotUser } from "./administration-module";

type Role = PilotUser["roles"][number];
const roleKeys = { Administrator: "administrator", Coordinator: "coordinator", Moderator: "moderator", Resident: "resident" } as const;
type Action = "set-access" | "set-roles";
type Props = {
  user: PilotUser; locale: "en" | "fil"; pending: boolean; editing: boolean;
  edit(): void; close(): void; save(action: Action, input: unknown): Promise<void>;
};

export function PersonAccess(props: Props) {
  const { user, locale, editing, pending } = props;
  const t = (key: OperatingCopyKey) => operatingCopy(locale, key);
  const editButton = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);
  useEffect(() => {
    if (pending) return;
    if (wasEditing.current && !editing && document.activeElement === document.body) editButton.current?.focus();
    wasEditing.current = editing;
  }, [editing, pending]);
  const id = useId();
  const name = user.publicAlias || user.email || user.uid;
  const identity = user.email || user.uid;
  const label = name === identity ? name : name + " (" + identity + ")";
  const accessLabel = (value: PilotUser["access"]) => t(value === "revoked" ? "accessRevoked" : value === "approved" ? "approved" : "invitationOrOperatorAccess");
  const roleLabel = (roles: Role[]) => roles.map(role => t(roleKeys[role])).join(", ");
  return <article className="admin-person">
    <h3>{name}</h3>
    <p className="admin-private-detail">{identity} ? {t(user.emailVerified ? "verifiedEmail" : "emailNotVerified")}</p>
    <p>{accessLabel(user.access)} ? {roleLabel(user.roles)}</p>
    <button type="button" className="button button-quiet" ref={editButton} aria-expanded={editing}
      aria-controls={id} disabled={pending || editing} onClick={props.edit}>
      {locale === "en" ? "Edit access" : "Baguhin ang access"} ? {label}
    </button>
    <div id={id}>{editing && <Editor key={JSON.stringify([user.access, user.roles])} {...props}
      label={label} accessLabel={accessLabel} roleLabel={roleLabel} />}</div>
  </article>;
}

function Editor({ user, locale, pending, save, close, label, accessLabel, roleLabel }: Props & {
  label: string; accessLabel(value: PilotUser["access"]): string; roleLabel(roles: Role[]): string;
}) {
  const t = (key: OperatingCopyKey) => operatingCopy(locale, key);
  const fil = locale === "fil";
  const [action, setAction] = useState<Action>("set-access");
  const [access, setAccess] = useState<PilotUser["access"]>(user.access);
  const [roles, setRoles] = useState(user.roles);
  const [reason, setReason] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const actionId = useId();
  const actionSelect = useRef<HTMLSelectElement>(null);
  const reviewHeading = useRef<HTMLLegendElement>(null);
  useEffect(() => {
    if (reviewing) reviewHeading.current?.focus();
    else actionSelect.current?.focus();
  }, [reviewing]);
  const accessChange = action === "set-access";
  const changed = accessChange ? access && access !== user.access
    : roles.length > 0 && (roles.length !== user.roles.length || roles.some(role => !user.roles.includes(role)));
  const review = fil ? "Suriin ang pagbabago" : "Review change";
  const reasonLabel = t(accessChange ? "accessReason" : "roleChangeReason");
  const cancel = <button type="button" className="button button-quiet" onClick={close}>{fil ? "Kanselahin" : "Cancel"}</button>;
  if (reviewing) return <fieldset disabled={pending}>
    <legend tabIndex={-1} ref={reviewHeading}>{review} ? {label}</legend>
    <dl>
      <dt>{fil ? "Kasalukuyan" : "Current"}</dt><dd>{accessChange ? accessLabel(user.access) : roleLabel(user.roles)}</dd>
      <dt>{fil ? "Iminungkahi" : "Proposed"}</dt><dd>{accessChange ? accessLabel(access) : roleLabel(roles)}</dd>
      <dt>{reasonLabel}</dt><dd>{reason.trim()}</dd>
    </dl>
    <button type="button" className="button button-dark" onClick={() => void save(action, {
      uid: user.uid, reason: reason.trim(), ...(accessChange ? { access } : { roles }),
    })}>{fil ? "Kumpirmahin ang pagbabago" : "Confirm change"}</button>
    {cancel}
  </fieldset>;
  return <form onSubmit={event => { event.preventDefault(); if (changed && reason.trim()) setReviewing(true); }}>
    <fieldset disabled={pending}>
      <legend>{label}</legend>
      <label htmlFor={actionId}>{fil ? "Baguhin" : "Change"}</label><select ref={actionSelect} id={actionId} value={action} onChange={event => {
        setAction(event.target.value as Action); setReason("");
      }}>
        <option value="set-access">{t("pilotAccess")}</option><option value="set-roles">{t("capabilities")}</option>
      </select>
      {accessChange ? <label>{t("accessDecision")}<select required value={access ?? ""} onChange={event => setAccess(event.target.value as PilotUser["access"])}>
        <option value="" disabled>{fil ? "Pumili ng desisyon" : "Choose a decision"}</option>
        <option value="approved">{t("approve")}</option><option value="revoked">{t("revoke")}</option>
      </select></label> : <div className="admin-role-options">{allowedRoles.map(role => <label key={role}>
        <input type="checkbox" checked={roles.includes(role)} onChange={event => setRoles(event.target.checked ? [...roles, role] : roles.filter(value => value !== role))} />
        {t(roleKeys[role])}
      </label>)}</div>}
      <label>{reasonLabel}<input required maxLength={500} value={reason} onChange={event => setReason(event.target.value)} /></label>
      <button className="button button-dark" disabled={!changed || !reason.trim()}>{review}</button>
      {cancel}
    </fieldset>
  </form>;
}
