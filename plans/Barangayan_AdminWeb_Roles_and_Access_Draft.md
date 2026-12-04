# BARANGAYAN Admin Web Screen Access

**Draft for implementation review**

## Default access by role

| Role | Screens | Access |
| --- | --- | --- |
| Administrator | All admin web screens, including the six administration screens below | Read, create, edit, update, delete, and restore wherever the screen or record supports the action. |
| Barangay Captain | All admin web screens, including the six administration screens below | Read, create, edit, update, delete, and restore wherever the screen or record supports the action. |
| Kagawad | Dashboard, Profile, Announcements, FAQ content, Terms & Privacy, About Us. Assigned committee screens may include Hub, Incident Reports, Incident Map, Evacuation Centers, Evacuation Routing, Health, and Medical Applicants. | Read listed screens within the assigned scope. Edit own Profile, FAQ entries, and About Us content. Create, edit, or update committee records only when the assignment grants the specific operation, such as publishing a DRRM closure. Terms & Privacy is read-only. |
| Sangguniang Kabataan (SK) Chairman | Dashboard, Profile, Announcements, FAQ content, Terms & Privacy, About Us | Read listed screens. Edit own Profile, FAQ entries, and About Us content. Dashboard access is limited to youth-program summaries. Terms & Privacy is read-only. |
| Secretary | Dashboard, Profile, Services, Requests, Resident Directory, Households & Residents, Incident Reports, Incident Map, FAQ content, Terms & Privacy, About Us | Read listed screens. Edit own Profile, resident and household details, FAQ entries, and About Us content. Update residency verification, request status, incident assignment, and incident status. Services and Terms & Privacy are read-only. |
| Treasurer | Dashboard, Profile, Transactions | Read listed screens. Edit own Profile. Update Transactions to record confirmed pay-at-pickup collections. |
| Barangay Health Worker | Dashboard, Profile, Health, Medical Applicants | Read listed screens. Edit own Profile. Create and edit drives in Health. Update slots, stock, applicant eligibility, and attendance for authorized drives. |
| Tanod | Dashboard, Profile, Incident Reports, Incident Map, Evacuation Centers. Emergency QR when assigned to center check-in. | Read listed screens within the assigned scope. Edit own Profile. Create field notes and update assigned incidents to In Progress. Create check-in records only for the assigned center. |

**Access terms.** Read means view. Edit means change existing details or content. Update means change a workflow status, assignment, or other operational value. Create means add a record. Delete means remove a record through its supported deletion action. Restore means return an eligible archived or soft-deleted record. The table shows role defaults. Staff account overrides are defined below. Tanod access to Incident Reports and Incident Map is limited to assigned cases.

## Administration screens

By default, the Administrator and Barangay Captain have equal access to all six screens. Kagawad, SK Chairman, and Secretary also have the content permissions listed below.

| Screen | Roles | Access |
| --- | --- | --- |
| Staff member | Administrator, Barangay Captain | Read accounts, create by invitation, edit staff details, and update account status. Edit any staff account’s assigned role, screen access, and allowed actions as described below. Delete or restore accounts where supported. |
| FAQ content | Administrator, Barangay Captain, Kagawad, SK Chairman, Secretary | All listed roles can read and edit existing FAQ entries. The Administrator and Barangay Captain can also create entries, update visibility, and delete or restore eligible entries. |
| Terms & Privacy | Administrator, Barangay Captain, Kagawad, SK Chairman, Secretary | All listed roles can read. The Administrator and Barangay Captain can create initial content and edit existing content. |
| About Us | Administrator, Barangay Captain, Kagawad, SK Chairman, Secretary | All listed roles can read and edit existing page details. The Administrator and Barangay Captain can also create initial content and update publication status. |
| Settings | Administrator, Barangay Captain | Read and edit barangay settings. |
| Archives | Administrator, Barangay Captain | Read archived records, restore eligible records, and permanently delete records where supported. |

## Staff member permission settings

The Administrator and Barangay Captain can manage the permissions of any staff account from the Staff member screen. Permission changes apply to the selected account. Only these two roles can manage staff permissions, including when another role is granted custom access to the Staff member screen.

| Setting | Choices | How it works |
| --- | --- | --- |
| Assigned role | Administrator, Barangay Captain, Kagawad, Sangguniang Kabataan (SK) Chairman, Secretary, Treasurer, Barangay Health Worker, Tanod | Select one role per account. The assigned role supplies the default screens and actions in the first two tables. |
| Screen access | Default or Custom | **Default** inherits the role’s screens. **Custom** starts with those screens and lets the permission editor add or remove individual screens for that account. The screen list shows what is inherited, added, or removed. |
| Actions allowed per screen | Read, Create, Edit, Update, Delete, Restore | An inherited screen starts with the role’s default actions. For any allowed screen, the permission editor can add or remove actions supported by that screen. A newly added screen starts with Read, and other supported actions are granted explicitly. Removing a screen removes all its effective actions. |

Show the effective screen and action list before saving a permission change. Changing the assigned role loads the new role defaults. The permission editor can reapply any needed custom screens or actions before saving. Returning screen access to Default clears the screen overrides. The permission editor can separately reset a screen’s actions to their role defaults.

## Default actions by screen

These are the proposed role defaults before any account overrides. **All supported actions** includes Read, Create, Edit, Update, Delete, and Restore where the screen and record type support them.

### Administrator, Barangay Captain, Kagawad, and SK Chairman

| Screen | Administrator | Barangay Captain | Kagawad | SK Chairman |
| --- | --- | --- | --- | --- |
| Services | All supported actions | All supported actions | No access | No access |
| Announcements | All supported actions | All supported actions | Read | Read |
| Requests | All supported actions | All supported actions | No access | No access |
| Transactions | All supported actions | All supported actions | No access | No access |
| Resident directory | All supported actions | All supported actions | No access | No access |
| Incident reports | All supported actions | All supported actions | Read, Update assigned reports | No access |
| Incident map | Read | Read | Read assigned incidents | No access |
| Health | All supported actions | All supported actions | Read for assigned committee | No access |
| Medical Applicants | Read, Edit, Update, Delete, Restore | Read, Edit, Update, Delete, Restore | Read for assigned committee | No access |
| Hub | All supported actions | All supported actions | Read, Create, Edit, Update with Hub assignment | No access |
| Evacuation Centers | All supported actions | All supported actions | Read, Update with DRRM assignment | No access |
| Evacuation Routing | Read, Create, Edit, Update | Read, Create, Edit, Update | Read, Create, Update with DRRM assignment | No access |
| Emergency QR | Read, Create, Edit, Update | Read, Create, Edit, Update | No access | No access |
| Households & Residents | All supported actions | All supported actions | No access | No access |

### Secretary, Treasurer, Barangay Health Worker, and Tanod

| Screen | Secretary | Treasurer | Barangay Health Worker | Tanod |
| --- | --- | --- | --- | --- |
| Services | Read | No access | No access | No access |
| Announcements | No access | No access | No access | No access |
| Requests | Read, Update | No access | No access | No access |
| Transactions | No access | Read, Update | No access | No access |
| Resident directory | Read, Edit, Update | No access | No access | No access |
| Incident reports | Read, Update | No access | No access | Read, Create, Update for assigned reports |
| Incident map | Read | No access | No access | Read assigned incidents |
| Health | No access | No access | Read, Create, Edit, Update | No access |
| Medical Applicants | No access | No access | Read, Update | No access |
| Hub | No access | No access | No access | No access |
| Evacuation Centers | No access | No access | No access | Read |
| Evacuation Routing | No access | No access | No access | No access |
| Emergency QR | No access | No access | No access | Read, Create check-ins for assigned center |
| Households & Residents | Read, Edit | No access | No access | No access |


- **Requests and Transactions.** The Secretary updates document-request status. The Treasurer updates payment status only to record confirmed pay-at-pickup collections.
- **Incidents and emergency operations.** The Tanod creates field notes and marks assigned incidents In Progress. A Kagawad can update assigned incident records, manage Hub content, update center availability, or publish road conditions only when granted the duty for that operation. Health and Medical Applicants access for a Kagawad is limited to records needed for the assigned committee’s oversight.
- **Emergency QR.** For a Tanod, Create means recording an arrival at the assigned center. Generating or changing a center’s QR code is a separate action from logging an arrival.
- **Restore.** Restore applies to eligible records in the Archives workflow. An account needs the relevant record permission and access to Archives to use that workflow.
