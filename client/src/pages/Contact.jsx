import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { CheckCircle2 } from 'lucide-react';
import SEO from '../seo/SEO.jsx';
import { buildBreadcrumbSchema } from '../seo/structuredData.js';
import Breadcrumb from '../components/common/Breadcrumb.jsx';
import Button from '../components/common/Button.jsx';
import Input from '../components/common/Input.jsx';

export default function Contact() {
  const [submitted, setSubmitted] = useState(false);
  const breadcrumbs = [{ label: 'Home', href: '/' }, { label: 'Contact Us', href: '/contact' }];
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  const onSubmit = () => {
    setSubmitted(true);
    reset();
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <SEO
        title="Contact Filetivo – Support & Feedback"
        description="Reach out to the Filetivo team with bug reports, format requests, or security inquiries."
        canonicalPath="/contact"
        structuredData={buildBreadcrumbSchema(breadcrumbs)}
      />
      <Breadcrumb items={breadcrumbs} />

      <h1 className="text-[32px] sm:text-[40px] font-bold tracking-tight text-ink">Contact Us</h1>
      <p className="mt-2 text-[16px] text-ink-secondary">
        Have a question, bug report, or format request? Send us a message using the form below.
      </p>

      <div className="mt-8 rounded-card border border-line bg-surface p-6 sm:p-8">
        {submitted ? (
          <div className="flex items-start gap-3 text-ink">
            <CheckCircle2 className="h-6 w-6 text-success shrink-0 mt-0.5" />
            <div>
              <h2 className="text-[18px] font-semibold">Message Received</h2>
              <p className="mt-1 text-[14px] text-ink-secondary">
                Thank you for contacting Filetivo. Your message has been recorded for review.
              </p>
              <Button variant="secondary" className="mt-4" onClick={() => setSubmitted(false)}>
                Send Another Message
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <Input
              id="contact-name"
              label="Your Name"
              placeholder="Jane Doe"
              error={errors.name?.message}
              {...register('name', { required: 'Name is required', minLength: { value: 2, message: 'Enter at least 2 characters' } })}
            />
            <Input
              id="contact-email"
              type="email"
              label="Email Address"
              placeholder="you@example.com"
              error={errors.email?.message}
              {...register('email', {
                required: 'Email is required',
                pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' },
              })}
            />
            <div>
              <label htmlFor="contact-message" className="block text-[13px] font-medium text-ink mb-1.5">
                Message
              </label>
              <textarea
                id="contact-message"
                rows={5}
                placeholder="Tell us how we can help..."
                className="w-full rounded-btn border border-line bg-bg px-3.5 py-2.5 text-[14px] text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
                {...register('message', { required: 'Message is required', minLength: { value: 10, message: 'Enter at least 10 characters' } })}
              />
              {errors.message && <p className="mt-1 text-[12px] text-danger">{errors.message.message}</p>}
            </div>
            <Button type="submit" size="lg">
              Send Message
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
