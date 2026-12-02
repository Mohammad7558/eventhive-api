import { Router } from "express";
import { authenticate, authorizeRoles } from "../../middleware/auth.middleware";
import { eventControllers } from "./event.controller";

const router = Router();

router.get("/", eventControllers.getAllEvents);
router.get("/:id", eventControllers.getEventById);


router.post("/", authenticate, authorizeRoles("organizer"), eventControllers.createEvent);
router.patch("/:id", authenticate, authorizeRoles("organizer"), eventControllers.updateEvent);
router.delete("/:id", authenticate, authorizeRoles("organizer"), eventControllers.deleteEvent);

export const eventRoutes = router;
