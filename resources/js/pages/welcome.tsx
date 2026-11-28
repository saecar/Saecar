import { Head } from '@inertiajs/react';

export default function Welcome() {
    return (
        <>
            <Head title="Welcome" />
            <div className="flex min-h-screen flex-col items-center bg-ea-page p-6 text-ea-ink lg:justify-center lg:p-8 dark:bg-ea-sheet">
                <div className="flex w-full items-center justify-center opacity-100 transition-opacity duration-750 lg:grow starting:opacity-0">
                    <main className="flex w-full max-w-[335px] flex-col-reverse lg:max-w-4xl lg:flex-row">
                        <div className="flex-1 rounded-br-lg rounded-bl-lg bg-ea-sheet p-6 pb-12 text-[13px] leading-[20px] shadow-[inset_0px_0px_0px_1px_rgba(26,26,0,0.16)] lg:rounded-tl-lg lg:rounded-br-none lg:p-20 dark:bg-ea-surface dark:text-ea-ink">
                            <h1 className="mb-1 font-medium">
                                Let's get started
                            </h1>
                            <p className="mb-2 text-ea-muted dark:text-ea-muted-lg">
                                Laravel has an incredibly rich ecosystem.
                                <br />
                                We suggest starting with the following.
                            </p>
                            <ul className="mb-4 flex flex-col lg:mb-6">
                                <li className="relative flex items-center gap-4 py-2 before:absolute before:top-1/2 before:bottom-0 before:left-[0.4rem] before:border-l before-border-ea-muted dark:before-border-ea-muted">
                                    <span className="relative bg-ea-surface py-1 dark:bg-ea-surface-2">
                                        <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-ea-muted bg-ea-page shadow-[0px_0px_1px_0px_rgba(26,26,0,0.03),0px_1px_2px_0px_rgba(0,0,0,0.06)] dark:border-ea-muted dark:bg-ea-surface-2">
                                            <span className="h-1.5 w-1.5 rounded-full bg-ea-muted dark:bg-ea-surface-2" />
                                        </span>
                                    </span>
                                    <span>
                                        Read the
                                        <a
                                            href="https://laravel.com/docs"
                                            target="_blank"
                                            className="ml-1 inline-flex items-center space-x-1 font-medium text-ea-accent underline underline-offset-4 dark:text-ea-accent">
                                            <span>Documentation</span>
                                            <svg
                                                width={10}
                                                height={11}
                                                viewBox="0 0 10 11"
                                                fill="none"
                                                xmlns="http://www.w3.org/2000/svg"
                                                className="h-2.5 w-2.5"
                                            >
                                                <path
                                                    d="M7.70833 6.95834V2.79167H3.54167M2.5 8L7.5 3.00001"
                                                    stroke="currentColor"
                                                    strokeLinecap="square"
                                                />
                                            </svg>
                                        </a>
                                    </span>
                                </li>
                            </ul>
                        </div>
                    </main>
                </div>
            </div>
        </>
    );
}