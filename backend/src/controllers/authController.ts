import type {Context} from 'hono';
import {handleGoogleCallback,handleGoogleSignIn,handleLogout,type GoogleAuthConfig} from '../services/authService.js';
import type {Database} from '../models/types.js';

export function createAuthController(db:Database,authConfig:GoogleAuthConfig){
  return {
    signIn:(c:Context)=>handleGoogleSignIn(c,authConfig),
    callback:(c:Context)=>handleGoogleCallback(c,authConfig,db),
    logout:(c:Context)=>handleLogout(c,authConfig,db)
  };
}
