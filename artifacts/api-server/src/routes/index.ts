import { Router, type IRouter } from "express";
import healthRouter from "./health";
import reflectionRouter from "./reflection";

const router: IRouter = Router();

router.use(healthRouter);
router.use(reflectionRouter);

export default router;
