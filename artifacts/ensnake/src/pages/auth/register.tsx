import { useState } from "react";
import { Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Activity, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";

import { useRegister } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

const registerSchema = z.object({
  fullName: z.string().min(2, { message: "Full name is required" }),
  username: z.string().min(3, { message: "Username must be at least 3 characters" }),
  email: z.string().email({ message: "Invalid email address" }),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
  referralCode: z.string().min(3, { message: "Referral code prefix is required" }),
});

export default function Register() {
  const [submitted, setSubmitted] = useState(false);
  const { toast } = useToast();
  
  const form = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      username: "",
      email: "",
      password: "",
      referralCode: "",
    },
  });

  const registerMutation = useRegister({
    mutation: {
      onSuccess: () => {
        setSubmitted(true);
      },
      onError: (error: any) => {
        toast({
          title: "Registration failed",
          description: error?.data?.error || error?.data?.message || "There was an error submitting your application.",
          variant: "destructive",
        });
      },
    },
  });

  function onSubmit(values: z.infer<typeof registerSchema>) {
    registerMutation.mutate({ data: values });
  }

  return (
    <div className="min-h-screen bg-black flex flex-col justify-center items-center p-4 relative overflow-hidden py-12">
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-primary/10 blur-[120px] rounded-full"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-primary/5 blur-[100px] rounded-full"></div>
      </div>

      {submitted ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md z-10 text-center"
        >
          <div className="bg-card/50 backdrop-blur border border-primary/20 rounded-xl p-10 shadow-2xl shadow-primary/5 space-y-6">
            <div className="flex justify-center">
              <div className="bg-primary/10 p-4 rounded-full border border-primary/20">
                <CheckCircle2 className="w-12 h-12 text-primary" />
              </div>
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-white">Application Submitted</h2>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Your affiliate application is under review. The admin will approve your account shortly — you'll be able to log in once approved.
              </p>
            </div>
            <Link href="/login">
              <button className="w-full bg-primary text-black font-bold uppercase tracking-wider py-2.5 rounded-md hover:bg-primary/90 transition-colors text-sm">
                Back to Login
              </button>
            </Link>
          </div>
        </motion.div>
      ) : (

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-lg z-10"
      >
        <div className="flex flex-col items-center mb-8">
          <div className="bg-primary/10 p-3 rounded-full mb-4 border border-primary/20">
            <Activity className="w-10 h-10 text-primary" />
          </div>
          <h1 className="text-3xl font-bold text-white tracking-widest">ENSNAKE</h1>
          <p className="text-muted-foreground mt-2 uppercase tracking-widest text-xs">Affiliate Application</p>
        </div>

        <Card className="bg-card/50 backdrop-blur border-primary/20 shadow-2xl shadow-primary/5">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold text-center">Partner Request</CardTitle>
            <CardDescription className="text-center">
              Complete the form to register as an affiliate
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="fullName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-gray-300">Legal Name</FormLabel>
                        <FormControl>
                          <Input placeholder="John Doe" className="bg-black border-border focus-visible:ring-primary text-white" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="username"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-gray-300">Username</FormLabel>
                        <FormControl>
                          <Input placeholder="johndoe" className="bg-black border-border focus-visible:ring-primary text-white" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-300">Email Address</FormLabel>
                      <FormControl>
                        <Input placeholder="agent@ensnake.gg" className="bg-black border-border focus-visible:ring-primary text-white" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-300">Password</FormLabel>
                      <FormControl>
                        <Input type="password" placeholder="••••••••" className="bg-black border-border focus-visible:ring-primary text-white" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="referralCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-300">Desired Referral Code</FormLabel>
                      <FormControl>
                        <Input placeholder="SNAKE-JOHN" className="bg-black border-border focus-visible:ring-primary text-white uppercase" {...field} onChange={(e) => field.onChange(e.target.value.toUpperCase())} />
                      </FormControl>
                      <CardDescription className="text-xs">This will be your unique identifier: ensnake.gg/ref/{field.value || 'CODE'}</CardDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button 
                  type="submit" 
                  className="w-full bg-primary text-black hover:bg-primary/90 font-bold uppercase tracking-wider mt-6"
                  disabled={registerMutation.isPending}
                >
                  {registerMutation.isPending ? "Processing..." : "Submit Application"}
                </Button>
              </form>
            </Form>
          </CardContent>
          <CardFooter className="flex justify-center border-t border-border/50 pt-6">
            <p className="text-sm text-muted-foreground">
              Already have access?{" "}
              <Link href="/login" className="text-primary hover:underline font-medium">
                Initialize Session
              </Link>
            </p>
          </CardFooter>
        </Card>
      </motion.div>
      )}
    </div>
  );
}
