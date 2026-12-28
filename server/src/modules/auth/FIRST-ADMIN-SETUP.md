# First administrator setup

Apply the database migrations and seed the project's roles and permissions before setup. Open `/admin/setup`, enter the administrator's name, email and password, and sign in at `/admin/login` after creation. Setup creates an active System Administrator directly; it does not send an activation email or verify ownership of the entered email. Ensure the address is correct for future password recovery.

Setup is available without a private setup key and permanently closes for this database once any System Administrator account exists, including a suspended, deactivated or deleted account. Additional administrators must be created through Users & Roles. If recovery is needed after the initial account is lost, use an authorized administrative recovery process rather than reopening public setup.

The existing role seed remains necessary for role permissions. Role seeding and database migrations must be completed before setup.

The platform allows up to three non-deleted administrators in total, counting both System Administrator and Organisation Administrator accounts, including pending, suspended and deactivated accounts. A System Administrator can invite additional administrators from Users & Roles or assign those roles to existing users. Removing or changing an administrator's role frees a place.
