import { OrbisOneLoginConfig } from './orbisoneLoginConfig';

export class OrbisOneApprovalConfig {
  public static readonly approvalUrl = new URL(
    '/Access/ApprovalSystem/Approval#txn-PTY',
    OrbisOneLoginConfig.baseURL
  ).toString();
}
