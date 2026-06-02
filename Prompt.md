This is a Next JS project. It must have an integrated backend connected using Prisma ORM.

It uses Next Auth for authorization in the app. The credentials are checked using the backend's Manager table.

This application has **Managers** who work effectively as users. There are also **Employees**. A Manager can have multiple Employees but two Managers cannot have the same Employee. The there are **Devices** which refers to wearable devices that send health data. Since there are a limited number of Devices, they can be assigned to a different Employee at different time intervals. There is a **DeviceAssignment** auxiliary table for that. And finally the **HealthReading** table that captures the readings by device. Refer to the Prisma Schema for clarification.

I will breakdown the application parts.

# 1. Login Page Route
Uses Next Auth for authentication. Requires a route and uses email and password for authentication. Don't forget to add the mail icon for email and lock icon for password on the form.

# 2. Dashboard Page Route (Guarded by authentication)
Leave it blank by now. Make a page Navbar Header with a Log Out button.

For now this is enough. We can advance with other features in the future.