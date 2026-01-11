import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';
import bcrypt from 'bcrypt';

const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true
    }
  },
  newsletter: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    allowNull: false
  },
  password: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      len: [6, 255]
    }
  },
  first_name: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  last_name: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  phone: {
    type: DataTypes.STRING(20),
    allowNull: true
  },
  document: {
    type: DataTypes.STRING(20),
    allowNull: true
  },
  role: {
    type: DataTypes.ENUM('admin', 'cliente', 'mayorista', 'comercial', 'logistica', 'produccion'),
    defaultValue: 'cliente',
    allowNull: false
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  address: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  address_details: {
    type: DataTypes.STRING(200),
    allowNull: true
  },
  city: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  department: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  postal_code: {
    type: DataTypes.STRING(20),
    allowNull: true
  },
  country: {
    type: DataTypes.STRING(100),
    allowNull: true,
    defaultValue: 'Colombia'
  },
  resetPasswordToken: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  resetPasswordExpires: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  tableName: 'users',
  underscored: true,
  hooks: {
    beforeCreate: async (user) => {
      if (user.password) {
        const salt = await bcrypt.genSalt(12);
        user.password = await bcrypt.hash(user.password, salt);
      }
    },
    beforeUpdate: async (user) => {
      if (user.changed('password') && user.password) {
        const salt = await bcrypt.genSalt(12);
        user.password = await bcrypt.hash(user.password, salt);
      }
    }
  }
});

User.prototype.comparePassword = async function(candidatePassword) {
  try {
    // Validar que la contraseña candidata existe
    if (!candidatePassword) {
      console.error('❌ [comparePassword] Contraseña candidata vacía');
      return false;
    }

    // Validar que el hash almacenado existe
    if (!this.password) {
      console.error('❌ [comparePassword] Hash de contraseña no encontrado en usuario:', this.email);
      return false;
    }

    // Comparar contraseñas
    const isMatch = await bcrypt.compare(candidatePassword, this.password);
    console.log(`✅ [comparePassword] Comparación para ${this.email}: ${isMatch ? 'ÉXITO' : 'FALLO'}`);
    return isMatch;
  } catch (error) {
    console.error('❌ [comparePassword] Error comparando contraseñas:', {
      email: this.email,
      error: error.message,
      stack: error.stack
    });
    return false;
  }
};

export default User;