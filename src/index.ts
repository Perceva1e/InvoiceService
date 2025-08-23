import { config } from 'dotenv';
config();
import express, { Express} from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import router from './routes/routes';
import errorHandler from './middlewares/errorHandler';
import { sequelize } from './models/db';
import './workers/invoiceWorker'; 
import swaggerUi from 'swagger-ui-express';
import swaggerDocument from '../swagger.json';

const app: Express = express();
const PORT = process.env.PORT;

app.use(cors());
app.use(helmet());
app.use(express.json());
app.use(morgan('dev'));

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

app.use('/', router);

app.use(errorHandler);

(async () => {
  try {
    await sequelize.sync(); 
    console.log('Database connected');
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Database error:', err);
    process.exit(1);
  }
})();