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
